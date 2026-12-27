using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Destinations.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Hotels.Queries.SearchHotels;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.UnitTests.Hotels;

public class SearchHotelsQueryHandlerTests
{
    private static readonly DateOnly CheckIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10));
    private static readonly DateOnly CheckOut = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(13));

    [Fact]
    public async Task Validator_ShouldRejectInvalidDatesGuestsAndPagination()
    {
        var validator = new SearchHotelsQueryValidator();
        var invalid = new SearchHotelsQuery(
            "rome",
            DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
            DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-2)),
            Adults: 0,
            Children: -1,
            Rooms: 0,
            MinPrice: 300m,
            MaxPrice: 100m,
            Page: 0,
            PageSize: 100);

        var result = await validator.ValidateAsync(invalid);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SearchHotelsQuery.CheckIn));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SearchHotelsQuery.CheckOut));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SearchHotelsQuery.Adults));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SearchHotelsQuery.Page));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(SearchHotelsQuery.PageSize));
    }

    [Fact]
    public async Task Handle_WhenNoCatalogCandidates_ShouldReturnEmptyAndSkipOfferProvider()
    {
        var readRepo = new FakeHotelReadRepository([]);
        var offerProvider = new FakeHotelOfferProvider(new Dictionary<Guid, HotelLowestOfferSummary>());
        var handler = new SearchHotelsQueryHandler(readRepo, offerProvider);

        var result = await handler.Handle(new SearchHotelsQuery("atlantis", CheckIn, CheckOut), CancellationToken.None);

        Assert.Empty(result.Items);
        Assert.Equal(0, result.TotalCount);
        Assert.False(offerProvider.LowestOffersCalled);
    }

    [Fact]
    public async Task Handle_ShouldFilterByPriceAndFreeCancellationAndSortByPriceAsc()
    {
        var h1 = Guid.NewGuid();
        var h2 = Guid.NewGuid();
        var h3 = Guid.NewGuid();
        var h4 = Guid.NewGuid();

        var candidates = new[]
        {
            CreateCandidate(h1, "Expensive Hotel", 4.9m, 200, 1.5),
            CreateCandidate(h2, "Budget NonRefund", 4.5m, 100, 2.0),
            CreateCandidate(h3, "Mid FreeCancel", 4.7m, 300, 0.8),
            CreateCandidate(h4, "Sold Out Hotel", 4.8m, 150, 0.5)
        };

        var offers = new Dictionary<Guid, HotelLowestOfferSummary>
        {
            [h1] = new(h1, true, new MoneyDto(450m, "USD"), new MoneyDto(1350m, "USD"), true),
            [h2] = new(h2, true, new MoneyDto(120m, "USD"), new MoneyDto(360m, "USD"), false),
            [h3] = new(h3, true, new MoneyDto(180m, "USD"), new MoneyDto(540m, "USD"), true),
            [h4] = new(h4, false, new MoneyDto(90m, "USD"), new MoneyDto(270m, "USD"), true)
        };

        var handler = new SearchHotelsQueryHandler(
            new FakeHotelReadRepository(candidates),
            new FakeHotelOfferProvider(offers));

        var query = new SearchHotelsQuery(
            "rome",
            CheckIn,
            CheckOut,
            MinPrice: 100m,
            MaxPrice: 400m,
            FreeCancellationOnly: true,
            SortBy: HotelSortBy.PriceAsc);

        var result = await handler.Handle(query, CancellationToken.None);

        Assert.Single(result.Items);
        Assert.Equal(h3, result.Items[0].Id);
        Assert.Equal(180m, result.Items[0].LowestNightlyPrice.Amount);
    }

    [Fact]
    public async Task Handle_ShouldComputeGuestsPerRoomAndPaginate()
    {
        var h1 = Guid.NewGuid();
        var h2 = Guid.NewGuid();
        var h3 = Guid.NewGuid();

        var candidates = new[]
        {
            CreateCandidate(h1, "Hotel A", 4.2m, 50, 3.0),
            CreateCandidate(h2, "Hotel B", 4.8m, 120, 1.0),
            CreateCandidate(h3, "Hotel C", 4.5m, 80, 2.0)
        };

        var offers = new Dictionary<Guid, HotelLowestOfferSummary>
        {
            [h1] = new(h1, true, new MoneyDto(100m, "USD"), new MoneyDto(300m, "USD"), true),
            [h2] = new(h2, true, new MoneyDto(200m, "USD"), new MoneyDto(600m, "USD"), true),
            [h3] = new(h3, true, new MoneyDto(150m, "USD"), new MoneyDto(450m, "USD"), true)
        };

        var readRepo = new FakeHotelReadRepository(candidates);
        var handler = new SearchHotelsQueryHandler(readRepo, new FakeHotelOfferProvider(offers));

        var result = await handler.Handle(
            new SearchHotelsQuery("rome", CheckIn, CheckOut, Adults: 5, Children: 3, Rooms: 2, SortBy: HotelSortBy.RatingDesc, Page: 2, PageSize: 1),
            CancellationToken.None);

        Assert.Equal(3, readRepo.LastFilter!.RequiredAdultsPerRoom);
        Assert.Equal(2, readRepo.LastFilter!.RequiredChildrenPerRoom);
        Assert.Equal(3, result.TotalCount);
        Assert.Equal(3, result.TotalPages);
        Assert.True(result.HasPreviousPage);
        Assert.True(result.HasNextPage);
        Assert.Single(result.Items);
        Assert.Equal(h3, result.Items[0].Id);
    }

    [Fact]
    public async Task Handle_ShouldPreserveAllAmenityCodesWithoutTruncatingAtFive()
    {
        var hotelId = Guid.NewGuid();
        var amenities = new[]
        {
            "24h-front-desk", "airport-shuttle", "balcony", "bar-lounge",
            "beachfront", "fitness-center", "free-wifi", "swimming-pool"
        };

        var candidate = new HotelCatalogCandidate(
            hotelId,
            Guid.NewGuid(),
            "Antalya",
            "antalya",
            "Turkey",
            "Coast Resort",
            "coast-resort",
            PropertyType.Resort,
            5,
            "Antalya",
            "Lara",
            36.85,
            30.85,
            2.5,
            4.8m,
            90,
            "https://cdn.example.com/coast.jpg",
            amenities);

        var offers = new Dictionary<Guid, HotelLowestOfferSummary>
        {
            [hotelId] = new(hotelId, true, new MoneyDto(220m, "USD"), new MoneyDto(660m, "USD"), true)
        };

        var handler = new SearchHotelsQueryHandler(
            new FakeHotelReadRepository([candidate]),
            new FakeHotelOfferProvider(offers));

        var result = await handler.Handle(
            new SearchHotelsQuery("antalya", CheckIn, CheckOut, AmenityCodes: ["swimming-pool"]),
            CancellationToken.None);

        Assert.Single(result.Items);
        Assert.Equal(amenities.Length, result.Items[0].HighlightAmenityCodes.Count);
        Assert.Contains("swimming-pool", result.Items[0].HighlightAmenityCodes);
    }

    private static HotelCatalogCandidate CreateCandidate(
        Guid id,
        string name,
        decimal rating,
        int reviews,
        double distanceKm) =>
        new(
            id,
            Guid.NewGuid(),
            "Rome",
            "rome",
            "Italy",
            name,
            name.ToLowerInvariant().Replace(' ', '-'),
            PropertyType.Hotel,
            4,
            "Rome",
            "Centrum",
            41.9,
            12.5,
            distanceKm,
            rating,
            reviews,
            "https://cdn.example.com/hotel.jpg",
            ["free-wifi", "restaurant"]);

    private sealed class FakeHotelReadRepository : IHotelReadRepository
    {
        private readonly IReadOnlyList<HotelCatalogCandidate> _candidates;
        public HotelCatalogFilter? LastFilter { get; private set; }

        public FakeHotelReadRepository(IReadOnlyList<HotelCatalogCandidate> candidates)
        {
            _candidates = candidates;
        }

        public Task<IReadOnlyList<HotelCatalogCandidate>> SearchCatalogCandidatesAsync(
            HotelCatalogFilter filter,
            CancellationToken cancellationToken = default)
        {
            LastFilter = filter;
            return Task.FromResult(_candidates);
        }

        public Task<HotelDetailsDto?> GetHotelDetailsByIdOrSlugAsync(string idOrSlug, CancellationToken cancellationToken = default) =>
            Task.FromResult<HotelDetailsDto?>(null);

        public Task<IReadOnlyList<DestinationListItemDto>> GetDestinationsAsync(string? search, bool? featuredOnly, int limit, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<DestinationListItemDto>>(Array.Empty<DestinationListItemDto>());

        public Task<DestinationDetailDto?> GetDestinationBySlugAsync(string slug, CancellationToken cancellationToken = default) =>
            Task.FromResult<DestinationDetailDto?>(null);
    }

    private sealed class FakeHotelOfferProvider : IHotelOfferProvider
    {
        private readonly IReadOnlyDictionary<Guid, HotelLowestOfferSummary> _summaries;
        public bool LowestOffersCalled { get; private set; }

        public FakeHotelOfferProvider(IReadOnlyDictionary<Guid, HotelLowestOfferSummary> summaries)
        {
            _summaries = summaries;
        }

        public Task<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>> GetLowestOffersAsync(
            IReadOnlyList<Guid> hotelIds,
            HotelOfferCriteria criteria,
            CancellationToken cancellationToken = default)
        {
            LowestOffersCalled = true;
            return Task.FromResult(_summaries);
        }

        public Task<IReadOnlyList<RoomOfferDto>> GetRoomOffersAsync(
            Guid hotelId,
            HotelOfferCriteria criteria,
            CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<RoomOfferDto>>(Array.Empty<RoomOfferDto>());

        public Task<OfferVerificationResult> VerifyOfferAsync(
            OfferVerificationRequest request,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(new OfferVerificationResult(false, "Not used", null));
    }
}
