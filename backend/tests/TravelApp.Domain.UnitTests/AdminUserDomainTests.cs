using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.UnitTests;

public class AdminUserDomainTests
{
    [Fact]
    public void User_ChangeRole_ShouldUpdateRoleAndRejectInvalidEnum()
    {
        var user = new User("admin@voyago.demo", "hash");
        Assert.Equal(UserRole.User, user.Role);
        Assert.True(user.IsActive);

        user.ChangeRole(UserRole.Admin);
        Assert.Equal(UserRole.Admin, user.Role);
        Assert.NotNull(user.UpdatedAtUtc);

        Assert.Throws<DomainException>(() => user.ChangeRole((UserRole)99));
    }

    [Fact]
    public void User_SetActiveFalse_ShouldSuspendAndRevokeRefreshToken()
    {
        var user = new User("traveler@voyago.demo", "hash");
        user.SetRefreshToken("token-123", DateTime.UtcNow.AddDays(7));

        user.SetActive(false);

        Assert.False(user.IsActive);
        Assert.Null(user.RefreshToken);
        Assert.Null(user.RefreshTokenExpiryTimeUtc);
        Assert.NotNull(user.UpdatedAtUtc);

        user.SetActive(true);
        Assert.True(user.IsActive);
    }

    [Fact]
    public void Hotel_ChangeDestination_And_Airport_ChangeCity_ShouldValidateNonEmptyGuid()
    {
        var hotel = new Hotel(
            Guid.NewGuid(),
            "Test Hotel",
            "test-hotel",
            "Desc",
            PropertyType.Hotel,
            4,
            Address.Create("Turkey", "Istanbul", "Main St"),
            GeoLocation.Create(41.0, 29.0));

        Assert.Throws<DomainException>(() => hotel.ChangeDestination(Guid.Empty));
        var nextDestId = Guid.NewGuid();
        hotel.ChangeDestination(nextDestId);
        Assert.Equal(nextDestId, hotel.DestinationId);

        var airport = new Airport(
            Guid.NewGuid(),
            "Istanbul Airport",
            "IST",
            "LTFM",
            "Europe/Istanbul",
            GeoLocation.Create(41.27, 28.75));

        Assert.Throws<DomainException>(() => airport.ChangeCity(Guid.Empty));
        var nextCityId = Guid.NewGuid();
        airport.ChangeCity(nextCityId);
        Assert.Equal(nextCityId, airport.CityId);
    }
}
