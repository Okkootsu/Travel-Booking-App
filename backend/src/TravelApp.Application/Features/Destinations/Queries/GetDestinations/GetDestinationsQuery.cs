using MediatR;
using TravelApp.Application.Features.Destinations.Models;

namespace TravelApp.Application.Features.Destinations.Queries.GetDestinations;

public sealed record GetDestinationsQuery(
    string? Search = null,
    bool? FeaturedOnly = null,
    int Limit = 20) : IRequest<IReadOnlyList<DestinationListItemDto>>;
