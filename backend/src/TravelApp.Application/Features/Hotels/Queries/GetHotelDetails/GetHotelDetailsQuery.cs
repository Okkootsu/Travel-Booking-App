using MediatR;
using TravelApp.Application.Features.Hotels.Models;

namespace TravelApp.Application.Features.Hotels.Queries.GetHotelDetails;

public sealed record GetHotelDetailsQuery(string IdOrSlug) : IRequest<HotelDetailsDto>;
