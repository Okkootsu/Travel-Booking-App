using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.ValueObjects;

public sealed class BookedItinerary
{
    private readonly List<BookedSegment> _segments = new();

    public int ItineraryOrder { get; private set; }
    public ItineraryDirection Direction { get; private set; }
    public int TotalDurationMinutes { get; private set; }
    public int StopsCount { get; private set; }
    public IReadOnlyCollection<BookedSegment> Segments => _segments.AsReadOnly();

    private BookedItinerary() { }

    private BookedItinerary(
        int itineraryOrder,
        ItineraryDirection direction,
        int totalDurationMinutes,
        int stopsCount,
        List<BookedSegment> segments)
    {
        ItineraryOrder = itineraryOrder;
        Direction = direction;
        TotalDurationMinutes = totalDurationMinutes;
        StopsCount = stopsCount;
        _segments.AddRange(segments);
    }

    public static BookedItinerary Create(
        int itineraryOrder,
        ItineraryDirection direction,
        IEnumerable<BookedSegment> segments)
    {
        if (itineraryOrder < 1)
            throw new DomainException("ItineraryOrder must be at least 1.");

        if (!Enum.IsDefined(direction))
            throw new DomainException("Invalid itinerary direction.");

        var ordered = (segments ?? throw new DomainException("Itinerary segments are required."))
            .Select(s => s.Copy())
            .OrderBy(s => s.SegmentOrder)
            .ToList();

        if (ordered.Count == 0)
            throw new DomainException("An itinerary must contain at least one segment.");

        for (var i = 0; i < ordered.Count; i++)
        {
            var expectedOrder = i + 1;
            if (ordered[i].SegmentOrder != expectedOrder)
                throw new DomainException("Itinerary segment orders must be contiguous starting at 1.");

            if (i > 0)
            {
                var previous = ordered[i - 1];
                var current = ordered[i];

                if (!string.Equals(previous.DestinationAirportCode, current.OriginAirportCode, StringComparison.Ordinal))
                {
                    throw new DomainException(
                        $"Connecting segment origin '{current.OriginAirportCode}' must match previous arrival '{previous.DestinationAirportCode}'.");
                }

                if (current.DepartureAtUtc <= previous.ArrivalAtUtc)
                {
                    throw new DomainException("Connecting segment departure must be after previous segment arrival.");
                }
            }
        }

        var firstDeparture = ordered[0].DepartureAtUtc;
        var lastArrival = ordered[^1].ArrivalAtUtc;
        var totalDuration = (int)Math.Round((lastArrival - firstDeparture).TotalMinutes, MidpointRounding.AwayFromZero);
        if (totalDuration <= 0)
            throw new DomainException("Itinerary total duration must be positive.");

        return new BookedItinerary(
            itineraryOrder,
            direction,
            totalDuration,
            ordered.Count - 1,
            ordered);
    }
}
