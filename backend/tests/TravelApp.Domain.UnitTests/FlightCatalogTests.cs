using TravelApp.Domain.Entities;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.UnitTests;

public class FlightCatalogTests
{
    [Fact]
    public void Country_ShouldNormalizeFieldsAndValidateIsoCode()
    {
        var country = new Country("  Turkey  ", "tr");

        Assert.Equal("Turkey", country.Name);
        Assert.Equal("TR", country.IsoCode);
        Assert.True(country.IsActive);

        country.SetActive(false);
        Assert.False(country.IsActive);

        Assert.Throws<DomainException>(() => new Country("", "TR"));
        Assert.Throws<DomainException>(() => new Country("Turkey", "TUR"));
        Assert.Throws<DomainException>(() => new Country("Turkey", "T1"));
    }

    [Fact]
    public void City_ShouldNormalizeOptionalIataCodeAndRequireCountryId()
    {
        var countryId = Guid.NewGuid();
        var city = new City(countryId, " Istanbul ", "ist");

        Assert.Equal(countryId, city.CountryId);
        Assert.Equal("Istanbul", city.Name);
        Assert.Equal("IST", city.IataCode);

        var cityNoCode = new City(countryId, "Bodrum");
        Assert.Null(cityNoCode.IataCode);

        Assert.Throws<DomainException>(() => new City(Guid.Empty, "Istanbul", "IST"));
        Assert.Throws<DomainException>(() => new City(countryId, "", "IST"));
        Assert.Throws<DomainException>(() => new City(countryId, "Istanbul", "IS"));
    }

    [Fact]
    public void Airport_ShouldValidateCodesTimeZoneAndLocation()
    {
        var cityId = Guid.NewGuid();
        var location = GeoLocation.Create(41.2753, 28.7519);
        var airport = new Airport(cityId, " Istanbul Airport ", "ist", "ltfm", " Europe/Istanbul ", location);

        Assert.Equal(cityId, airport.CityId);
        Assert.Equal("Istanbul Airport", airport.Name);
        Assert.Equal("IST", airport.IataCode);
        Assert.Equal("LTFM", airport.IcaoCode);
        Assert.Equal("Europe/Istanbul", airport.TimeZoneId);
        Assert.Equal(location, airport.Location);

        Assert.Throws<DomainException>(() => new Airport(Guid.Empty, "Istanbul Airport", "IST", "LTFM", "Europe/Istanbul", location));
        Assert.Throws<DomainException>(() => new Airport(cityId, "Istanbul Airport", "IS", "LTFM", "Europe/Istanbul", location));
        Assert.Throws<DomainException>(() => new Airport(cityId, "Istanbul Airport", "IST", "LTF", "Europe/Istanbul", location));
        Assert.Throws<DomainException>(() => new Airport(cityId, "Istanbul Airport", "IST", "LTFM", "", location));
        Assert.Throws<DomainException>(() => new Airport(cityId, "Istanbul Airport", "IST", "LTFM", "Europe/Istanbul", null!));
    }

    [Fact]
    public void Airline_ShouldAllowAlphanumericTwoCharIataCodeAndValidateIcao()
    {
        var airline = new Airline(" easyJet ", "u2", "ezy", " https://example.com/u2.png ");

        Assert.Equal("easyJet", airline.Name);
        Assert.Equal("U2", airline.IataCode);
        Assert.Equal("EZY", airline.IcaoCode);
        Assert.Equal("https://example.com/u2.png", airline.LogoUrl);

        Assert.Throws<DomainException>(() => new Airline("", "TK"));
        Assert.Throws<DomainException>(() => new Airline("Turkish Airlines", "TKY"));
        Assert.Throws<DomainException>(() => new Airline("Turkish Airlines", "TK", "TH"));
    }
}
