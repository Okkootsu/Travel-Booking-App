using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Destinations.Models;
using TravelApp.Application.Features.Destinations.Queries.GetDestinationBySlug;
using TravelApp.Application.Features.Destinations.Queries.GetDestinations;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Hotels.Queries.GetHotelDetails;
using TravelApp.Application.Features.Hotels.Queries.GetRoomOffers;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.UnitTests.Hotels;

public class HotelAndDestinationQueriesTests
{
    [Fact]
    public async Task GetHotelDetails_WhenMissing_ShouldThrowNotFoundException()
    {
        var handler = new GetHotelDetailsQueryHandler(new StubHotelReadRepository());

        await Assert.ThrowsAsync<NotFoundException>(() =>
            handler.Handle(new GetHotelDetailsQuery("unknown-hotel"), CancellationToken.None));
    }

    [Fact]
    public async Task GetDestinationBySlug_WhenMissing_ShouldThrowNotFoundException()
    {
        var handler = new GetDestinationBySlugQueryHandler(new StubHotelReadRepository());

        await Assert.ThrowsAsync<NotFoundException>(() =>
            handler.Handle(new GetDestinationBySlugQuery("unknown-city"), CancellationToken.None));
    }

    [Fact]
    public async Task GetRoomOffers_ShouldReturnOffersOrderedByRoomNameAndPrice()
    {
        var hotelId = Guid.NewGuid();
        var checkIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5));
        var checkOut = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(7));

        var offers = new List<RoomOfferDto>
        {
            CreateOffer(hotelId, "Superior Room", "FLEX-RO", 250m),
            CreateOffer(hotelId, "Deluxe Room", "STD-NR", 300m),
            CreateOffer(hotelId, "Superior Room", "STD-NR", 210m)
        };

        var handler = new GetRoomOffersQueryHandler(new StubHotelOfferProvider(offers));
        var result = await handler.Handle(new GetRoomOffersQuery(hotelId, checkIn, checkOut), CancellationToken.None);

        Assert.Equal(3, result.Count);
        Assert.Equal("Deluxe Room", result[0].RoomTypeName);
        Assert.Equal("Superior Room", result[1].RoomTypeName);
        Assert.Equal(210m, result[1].TotalPrice.Amount);
        Assert.Equal(250m, result[2].TotalPrice.Amount);
    }

    [Fact]
    public async Task GetDestinationsValidator_ShouldRejectOutOfRangeLimit()
    {
        var validator = new GetDestinationsQueryValidator();

        var zeroResult = await validator.ValidateAsync(new GetDestinationsQuery(Limit: 0));
        var overResult = await validator.ValidateAsync(new GetDestinationsQuery(Limit: 101));
        var validResult = await validator.ValidateAsync(new GetDestinationsQuery(Limit: 10));

        Assert.False(zeroResult.IsValid);
        Assert.False(overResult.IsValid);
        Assert.True(validResult.IsValid);
    }

    private static RoomOfferDto CreateOffer(Guid hotelId, string roomName, string planCode, decimal total) =>
        new(
            $"mock:{roomName}:{planCode}",
            hotelId,
            Guid.NewGuid(),
            roomName,
            planCode,
            planCode,
            MealPlan.RoomOnly,
            new CancellationPolicyDto(CancellationType.NonRefundable, null, 100m),
            new MoneyDto(total / 2m, "USD"),
            new MoneyDto(total - 20m, "USD"),
            new MoneyDto(20m, "USD"),
            new MoneyDto(total, "USD"),
            3,
            DateTime.UtcNow.AddMinutes(30));

    private sealed class StubHotelReadRepository : IHotelReadRepository
    {
        public Task<IReadOnlyList<HotelCatalogCandidate>> SearchCatalogCandidatesAsync(HotelCatalogFilter filter, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<HotelCatalogCandidate>>(Array.Empty<HotelCatalogCandidate>());

        public Task<HotelDetailsDto?> GetHotelDetailsByIdOrSlugAsync(string idOrSlug, CancellationToken cancellationToken = default) =>
            Task.FromResult<HotelDetailsDto?>(null);

        public Task<IReadOnlyList<DestinationListItemDto>> GetDestinationsAsync(string? search, bool? featuredOnly, int limit, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<DestinationListItemDto>>(Array.Empty<DestinationListItemDto>());

        public Task<DestinationDetailDto?> GetDestinationBySlugAsync(string slug, CancellationToken cancellationToken = default) =>
            Task.FromResult<DestinationDetailDto?>(null);
    }

    private sealed class StubHotelOfferProvider : IHotelOfferProvider
    {
        private readonly IReadOnlyList<RoomOfferDto> _offers;

        public StubHotelOfferProvider(IReadOnlyList<RoomOfferDto> offers)
        {
            _offers = offers;
        }

        public Task<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>> GetLowestOffersAsync(IReadOnlyList<Guid> hotelIds, HotelOfferCriteria criteria, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>>(new Dictionary<Guid, HotelLowestOfferSummary>());

        public Task<IReadOnlyList<RoomOfferDto>> GetRoomOffersAsync(Guid hotelId, HotelOfferCriteria criteria, CancellationToken cancellationToken = default) =>
            Task.FromResult(_offers);

        public Task<OfferVerificationResult> VerifyOfferAsync(OfferVerificationRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(new OfferVerificationResult(false, null, null));
    }
}
