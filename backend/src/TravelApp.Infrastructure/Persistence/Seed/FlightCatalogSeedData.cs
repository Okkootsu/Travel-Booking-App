using TravelApp.Domain.Entities;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Infrastructure.Persistence.Seed;

internal static class FlightCatalogSeedData
{
    internal sealed record CitySeed(string CountryIso, string Name, string? IataCode);
    internal sealed record AirportSeed(string CityName, string Name, string IataCode, string? IcaoCode, string TimeZoneId, double Lat, double Lon);

    public static IReadOnlyList<Country> CreateCountries() =>
    [
        new("Turkey", "TR"),
        new("United Kingdom", "GB"),
        new("France", "FR"),
        new("Germany", "DE"),
        new("Italy", "IT"),
        new("Spain", "ES"),
        new("Netherlands", "NL"),
        new("United Arab Emirates", "AE"),
        new("United States", "US"),
        new("Japan", "JP"),
        new("Singapore", "SG"),
        new("Thailand", "TH"),
        new("Australia", "AU"),
        new("Canada", "CA"),
        new("Switzerland", "CH")
    ];

    public static IReadOnlyList<CitySeed> CreateCitySeeds() =>
    [
        new("TR", "Istanbul", "IST"),
        new("TR", "Ankara", "ESB"),
        new("TR", "Izmir", "IZM"),
        new("TR", "Antalya", "AYT"),
        new("GB", "London", "LON"),
        new("FR", "Paris", "PAR"),
        new("DE", "Frankfurt", "FRA"),
        new("DE", "Berlin", "BER"),
        new("IT", "Rome", "ROM"),
        new("IT", "Milan", "MIL"),
        new("ES", "Madrid", "MAD"),
        new("ES", "Barcelona", "BCN"),
        new("NL", "Amsterdam", "AMS"),
        new("AE", "Dubai", "DXB"),
        new("US", "New York", "NYC"),
        new("JP", "Tokyo", "TYO"),
        new("SG", "Singapore", "SIN"),
        new("TH", "Bangkok", "BKK"),
        new("AU", "Sydney", "SYD"),
        new("CA", "Toronto", "YTO"),
        new("CH", "Zurich", "ZRH")
    ];

    public static IReadOnlyList<AirportSeed> CreateAirportSeeds() =>
    [
        new("Istanbul", "Istanbul Airport", "IST", "LTFM", "Europe/Istanbul", 41.2753, 28.7519),
        new("Istanbul", "Sabiha Gokcen International Airport", "SAW", "LTFJ", "Europe/Istanbul", 40.8986, 29.3092),
        new("Ankara", "Esenboga International Airport", "ESB", "LTAC", "Europe/Istanbul", 40.1281, 32.9951),
        new("Izmir", "Adnan Menderes Airport", "ADB", "LTBJ", "Europe/Istanbul", 38.2924, 27.1570),
        new("Antalya", "Antalya Airport", "AYT", "LTAI", "Europe/Istanbul", 36.8987, 30.8005),
        new("London", "London Heathrow Airport", "LHR", "EGLL", "Europe/London", 51.4700, -0.4543),
        new("London", "London Gatwick Airport", "LGW", "EGKK", "Europe/London", 51.1537, -0.1821),
        new("Paris", "Charles de Gaulle Airport", "CDG", "LFPG", "Europe/Paris", 49.0097, 2.5479),
        new("Paris", "Paris Orly Airport", "ORY", "LFPO", "Europe/Paris", 48.7262, 2.3652),
        new("Frankfurt", "Frankfurt Airport", "FRA", "EDDF", "Europe/Berlin", 50.0379, 8.5622),
        new("Berlin", "Berlin Brandenburg Airport", "BER", "EDDB", "Europe/Berlin", 52.3667, 13.5033),
        new("Rome", "Leonardo da Vinci–Fiumicino Airport", "FCO", "LIRF", "Europe/Rome", 41.8003, 12.2389),
        new("Milan", "Milan Malpensa Airport", "MXP", "LIMC", "Europe/Rome", 45.6301, 8.7231),
        new("Milan", "Milan Linate Airport", "LIN", "LIML", "Europe/Rome", 45.4494, 9.2783),
        new("Madrid", "Adolfo Suarez Madrid–Barajas Airport", "MAD", "LEMD", "Europe/Madrid", 40.4983, -3.5676),
        new("Barcelona", "Barcelona–El Prat Airport", "BCN", "LEBL", "Europe/Madrid", 41.2974, 2.0833),
        new("Amsterdam", "Amsterdam Airport Schiphol", "AMS", "EHAM", "Europe/Amsterdam", 52.3105, 4.7683),
        new("Dubai", "Dubai International Airport", "DXB", "OMDB", "Asia/Dubai", 25.2532, 55.3657),
        new("New York", "John F. Kennedy International Airport", "JFK", "KJFK", "America/New_York", 40.6413, -73.7781),
        new("New York", "Newark Liberty International Airport", "EWR", "KEWR", "America/New_York", 40.6895, -74.1745),
        new("Tokyo", "Haneda Airport", "HND", "RJTT", "Asia/Tokyo", 35.5494, 139.7798),
        new("Tokyo", "Narita International Airport", "NRT", "RJAA", "Asia/Tokyo", 35.7720, 140.3929),
        new("Singapore", "Singapore Changi Airport", "SIN", "WSSS", "Asia/Singapore", 1.3644, 103.9915),
        new("Bangkok", "Suvarnabhumi Airport", "BKK", "VTBS", "Asia/Bangkok", 13.6900, 100.7501),
        new("Sydney", "Sydney Kingsford Smith Airport", "SYD", "YSSY", "Australia/Sydney", -33.9399, 151.1753),
        new("Toronto", "Toronto Pearson International Airport", "YYZ", "CYYZ", "America/Toronto", 43.6777, -79.6248),
        new("Zurich", "Zurich Airport", "ZRH", "LSZH", "Europe/Zurich", 47.4582, 8.5555)
    ];

    public static IReadOnlyList<Airline> CreateAirlines() =>
    [
        new("Turkish Airlines", "TK", "THY"),
        new("Pegasus Airlines", "PC", "PGT"),
        new("British Airways", "BA", "BAW"),
        new("Lufthansa", "LH", "DLH"),
        new("Air France", "AF", "AFR"),
        new("KLM Royal Dutch Airlines", "KL", "KLM"),
        new("Emirates", "EK", "UAE"),
        new("Iberia", "IB", "IBE"),
        new("ITA Airways", "AZ", "ITY"),
        new("SWISS", "LX", "SWR"),
        new("Singapore Airlines", "SQ", "SIA"),
        new("Delta Air Lines", "DL", "DAL")
    ];

    public static Airport ToEntity(AirportSeed seed, Guid cityId) =>
        new(cityId, seed.Name, seed.IataCode, seed.IcaoCode, seed.TimeZoneId, GeoLocation.Create(seed.Lat, seed.Lon));
}
