using MediatR;
using TravelApp.Application.Features.Destinations.Models;

namespace TravelApp.Application.Features.Destinations.Queries.GetDestinationBySlug;

public sealed record GetDestinationBySlugQuery(string Slug) : IRequest<DestinationDetailDto>;
