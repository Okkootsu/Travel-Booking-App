using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Domain.Exceptions;
using CustomValidationException = TravelApp.Application.Common.Exceptions.ValidationException;
using FluentValidationException = FluentValidation.ValidationException;

namespace TravelApp.Api.Middlewares
{
    public class ExceptionHandlingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionHandlingMiddleware> _logger;

        public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (Exception ex)
            {
                await HandleExceptionAsync(context, ex);
            }
        }

        private async Task HandleExceptionAsync(HttpContext context, Exception exception)
        {
            context.Response.ContentType = "application/problem+json";
            var isTr = ErrorLocalizer.IsTurkish(context);

            var (statusCode, problemDetails) = exception switch
            {
              CustomValidationException customValEx => (
                    (int)HttpStatusCode.BadRequest,
                    (object)new ValidationProblemDetails(ErrorLocalizer.LocalizeErrors(customValEx.Errors, isTr))
                    {
                        Status = (int)HttpStatusCode.BadRequest,
                        Title = ErrorLocalizer.Localize("Validation Failure", isTr),
                        Detail = ErrorLocalizer.Localize("One or more validation errors occurred.", isTr)
                    }
                ),
                FluentValidationException fluentValEx => (
                    (int)HttpStatusCode.BadRequest,
                    (object)new ValidationProblemDetails(
                        ErrorLocalizer.LocalizeErrors(
                            fluentValEx.Errors
                                .GroupBy(e => e.PropertyName, e => e.ErrorMessage)
                                .ToDictionary(g => g.Key, g => g.ToArray()),
                            isTr)
                    )
                    {
                        Status = (int)HttpStatusCode.BadRequest,
                        Title = ErrorLocalizer.Localize("Validation Failure", isTr),
                        Detail = ErrorLocalizer.Localize("One or more validation errors occurred.", isTr)
                    }
                ),
                InvalidOperationException opEx => (
                    (int)HttpStatusCode.Conflict,
                    new ProblemDetails
                    {
                        Status = (int)HttpStatusCode.Conflict,
                        Title = ErrorLocalizer.Localize("Business Rule Violation", isTr),
                        Detail = ErrorLocalizer.Localize(opEx.Message, isTr)
                    }
                ),
                DomainException domainEx => (
                    (int)HttpStatusCode.BadRequest,
                    new ProblemDetails
                    {
                        Status = (int)HttpStatusCode.BadRequest,
                        Title = ErrorLocalizer.Localize("Domain Rule Violation", isTr),
                        Detail = ErrorLocalizer.Localize(domainEx.Message, isTr)
                    }
                ),
                UnauthorizedAccessException unauthEx => (
                    (int)HttpStatusCode.Unauthorized,
                    new ProblemDetails
                    {
                        Status = (int)HttpStatusCode.Unauthorized,
                        Title = ErrorLocalizer.Localize("Unauthorized", isTr),
                        Detail = ErrorLocalizer.Localize(unauthEx.Message, isTr)
                    }
                ),
                NotFoundException notFoundEx => (
                    (int)HttpStatusCode.NotFound,
                    new ProblemDetails
                    {
                        Status = (int)HttpStatusCode.NotFound,
                        Title = ErrorLocalizer.Localize("Not Found", isTr),
                        Detail = ErrorLocalizer.Localize(notFoundEx.Message, isTr)
                    }
                ),
                _ => (
                    (int)HttpStatusCode.InternalServerError,
                    new ProblemDetails
                    {
                        Status = (int)HttpStatusCode.InternalServerError,
                        Title = ErrorLocalizer.Localize("Server Error", isTr),
                        Detail = ErrorLocalizer.Localize("An unexpected server error occurred.", isTr)
                    }
                )
            };

            if (statusCode == (int)HttpStatusCode.InternalServerError)
            {
                _logger.LogError(exception, "An unhandled exception occurred: {Message}", exception.Message);
            }

            context.Response.StatusCode = statusCode;
            var json = JsonSerializer.Serialize(problemDetails);
            await context.Response.WriteAsync(json);
        }
    }
}