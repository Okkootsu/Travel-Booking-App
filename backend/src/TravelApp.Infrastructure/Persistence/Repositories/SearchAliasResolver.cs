using System.Globalization;
using System.Text;

namespace TravelApp.Infrastructure.Persistence.Repositories;

internal sealed record LocationMatch(
    string PrimaryPattern,
    string FoldedPattern,
    string[] MatchedCities,
    string[] MatchedCountries);

internal static class SearchAliasResolver
{
    private static readonly (string Alias, string CanonicalCity)[] CityAliases =
    [
        ("istanbul", "Istanbul"),
        ("izmir", "Izmir"),
        ("ankara", "Ankara"),
        ("antalya", "Antalya"),
        ("londra", "London"),
        ("london", "London"),
        ("roma", "Rome"),
        ("rome", "Rome"),
        ("barselona", "Barcelona"),
        ("barcelona", "Barcelona"),
        ("paris", "Paris"),
        ("dubai", "Dubai"),
        ("tokyo", "Tokyo"),
        ("new york", "New York"),
        ("newyork", "New York"),
        ("amsterdam", "Amsterdam"),
        ("bangkok", "Bangkok"),
        ("prag", "Prague"),
        ("prague", "Prague"),
        ("viyana", "Vienna"),
        ("vienna", "Vienna"),
        ("lizbon", "Lisbon"),
        ("lisbon", "Lisbon"),
        ("sidney", "Sydney"),
        ("sydney", "Sydney"),
        ("singapur", "Singapore"),
        ("singapore", "Singapore"),
        ("frankfurt", "Frankfurt"),
        ("berlin", "Berlin"),
        ("milano", "Milan"),
        ("milan", "Milan"),
        ("madrid", "Madrid"),
        ("toronto", "Toronto"),
        ("zurih", "Zurich"),
        ("zurich", "Zurich")
    ];

    private static readonly (string Alias, string CanonicalCountry)[] CountryAliases =
    [
        ("turkiye", "Turkey"),
        ("turkey", "Turkey"),
        ("ingiltere", "United Kingdom"),
        ("birlesik krallik", "United Kingdom"),
        ("united kingdom", "United Kingdom"),
        ("uk", "United Kingdom"),
        ("fransa", "France"),
        ("france", "France"),
        ("almanya", "Germany"),
        ("germany", "Germany"),
        ("italya", "Italy"),
        ("italy", "Italy"),
        ("ispanya", "Spain"),
        ("spain", "Spain"),
        ("hollanda", "Netherlands"),
        ("netherlands", "Netherlands"),
        ("birlesik arap emirlikleri", "United Arab Emirates"),
        ("bae", "United Arab Emirates"),
        ("uae", "United Arab Emirates"),
        ("united arab emirates", "United Arab Emirates"),
        ("amerika", "United States"),
        ("abd", "United States"),
        ("amerika birlesik devletleri", "United States"),
        ("usa", "United States"),
        ("united states", "United States"),
        ("japonya", "Japan"),
        ("japan", "Japan"),
        ("singapur", "Singapore"),
        ("singapore", "Singapore"),
        ("tayland", "Thailand"),
        ("thailand", "Thailand"),
        ("avustralya", "Australia"),
        ("australia", "Australia"),
        ("kanada", "Canada"),
        ("canada", "Canada"),
        ("isvicre", "Switzerland"),
        ("switzerland", "Switzerland"),
        ("cekya", "Czech Republic"),
        ("cek cumhuriyeti", "Czech Republic"),
        ("czech republic", "Czech Republic"),
        ("czechia", "Czech Republic"),
        ("avusturya", "Austria"),
        ("austria", "Austria"),
        ("portekiz", "Portugal"),
        ("portugal", "Portugal")
    ];

    private static readonly (string Alias, string Code)[] AmenityAliases =
    [
        // Hotel scope
        ("havuz", "swimming-pool"),
        ("yuzme havuzu", "swimming-pool"),
        ("swimming pool", "swimming-pool"),
        ("pool", "swimming-pool"),

        ("spa", "spa-wellness"),
        ("saglik", "spa-wellness"),
        ("wellness", "spa-wellness"),
        ("masaj", "spa-wellness"),

        ("spor", "fitness-center"),
        ("spor salonu", "fitness-center"),
        ("fitness", "fitness-center"),
        ("gym", "fitness-center"),

        ("restoran", "restaurant"),
        ("lokanta", "restaurant"),
        ("yemek", "restaurant"),
        ("restaurant", "restaurant"),

        ("havalimani servisi", "airport-shuttle"),
        ("havalimani transfer", "airport-shuttle"),
        ("transfer", "airport-shuttle"),
        ("servis", "airport-shuttle"),
        ("shuttle", "airport-shuttle"),

        ("otopark", "free-parking"),
        ("ucretsiz otopark", "free-parking"),
        ("park yeri", "free-parking"),
        ("parking", "free-parking"),
        ("free parking", "free-parking"),

        ("resepsiyon", "24h-front-desk"),
        ("24 saat resepsiyon", "24h-front-desk"),
        ("front desk", "24h-front-desk"),

        ("bar", "bar-lounge"),
        ("lounge", "bar-lounge"),
        ("dinlenme alani", "bar-lounge"),

        ("evcil hayvan", "pet-friendly"),
        ("hayvan dostu", "pet-friendly"),
        ("pet", "pet-friendly"),
        ("pets", "pet-friendly"),

        ("is merkezi", "business-center"),
        ("business", "business-center"),

        ("denize sifir", "beachfront"),
        ("plaj", "beachfront"),
        ("sahil", "beachfront"),
        ("beach", "beachfront"),
        ("beachfront", "beachfront"),

        ("sarj", "ev-charging"),
        ("elektrikli arac", "ev-charging"),
        ("ev charging", "ev-charging"),

        // Room scope
        ("klima", "air-conditioning"),
        ("air conditioning", "air-conditioning"),
        ("ac", "air-conditioning"),

        ("balkon", "balcony"),
        ("ozel balkon", "balcony"),
        ("balcony", "balcony"),

        ("minibar", "minibar"),
        ("mini bar", "minibar"),

        ("kahve", "coffee-maker"),
        ("cay", "coffee-maker"),
        ("kahve makinesi", "coffee-maker"),
        ("coffee", "coffee-maker"),

        ("kasa", "in-room-safe"),
        ("oda kasasi", "in-room-safe"),
        ("safe", "in-room-safe"),

        ("calisma masasi", "workspace-desk"),
        ("masa", "workspace-desk"),
        ("workspace", "workspace-desk"),
        ("desk", "workspace-desk"),

        ("kuvet", "bathtub"),
        ("banyo kuveti", "bathtub"),
        ("bathtub", "bathtub"),

        ("mutfak", "kitchenette"),
        ("mini mutfak", "kitchenette"),
        ("kitchen", "kitchenette"),
        ("kitchenette", "kitchenette"),

        ("deniz manzarasi", "sea-view"),
        ("manzara", "sea-view"),
        ("sea view", "sea-view"),
        ("waterfront", "sea-view"),

        ("ses yalitimi", "soundproofing"),
        ("ses yalitimli", "soundproofing"),
        ("soundproof", "soundproofing"),

        // Both scope
        ("wifi", "free-wifi"),
        ("wi-fi", "free-wifi"),
        ("wi fi", "free-wifi"),
        ("internet", "free-wifi"),
        ("ucretsiz wifi", "free-wifi"),
        ("ucretsiz wi-fi", "free-wifi"),
        ("ucretsiz internet", "free-wifi"),
        ("free wifi", "free-wifi"),

        ("engelli", "wheelchair-accessible"),
        ("tekerlekli sandalye", "wheelchair-accessible"),
        ("erisebilir", "wheelchair-accessible"),
        ("wheelchair", "wheelchair-accessible"),
        ("accessible", "wheelchair-accessible")
    ];

    public static string FoldDiacritics(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return string.Empty;

        var trimmed = input.Trim();
        var sb = new StringBuilder(trimmed.Length);

        foreach (var ch in trimmed)
        {
            switch (ch)
            {
                case 'İ':
                case 'I':
                case 'ı':
                case 'i':
                    sb.Append('i');
                    break;
                case 'Ş':
                case 'ş':
                    sb.Append('s');
                    break;
                case 'Ğ':
                case 'ğ':
                    sb.Append('g');
                    break;
                case 'Ü':
                case 'ü':
                    sb.Append('u');
                    break;
                case 'Ö':
                case 'ö':
                    sb.Append('o');
                    break;
                case 'Ç':
                case 'ç':
                    sb.Append('c');
                    break;
                default:
                    sb.Append(ch);
                    break;
            }
        }

        var normalized = sb.ToString().Normalize(NormalizationForm.FormD);
        var result = new StringBuilder(normalized.Length);

        foreach (var c in normalized)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(c);
            if (category != UnicodeCategory.NonSpacingMark)
            {
                result.Append(char.ToLowerInvariant(c));
            }
        }

        return result.ToString().Normalize(NormalizationForm.FormC);
    }

    public static LocationMatch ResolveLocationMatch(string rawTerm)
    {
        var trimmed = rawTerm.Trim();
        var folded = FoldDiacritics(trimmed);

        var matchedCities = new HashSet<string>(StringComparer.Ordinal);
        var matchedCountries = new HashSet<string>(StringComparer.Ordinal);

        if (folded.Length >= 2)
        {
            foreach (var (alias, city) in CityAliases)
            {
                if (IsAliasMatch(alias, folded))
                {
                    matchedCities.Add(city);
                }
            }

            foreach (var (alias, country) in CountryAliases)
            {
                if (IsAliasMatch(alias, folded))
                {
                    matchedCountries.Add(country);
                }
            }
        }

        return new LocationMatch(
            $"%{trimmed}%",
            $"%{folded}%",
            [.. matchedCities],
            [.. matchedCountries]);
    }

    public static string[] ExpandAmenityCodes(string rawTerm)
    {
        var folded = FoldDiacritics(rawTerm);
        if (folded.Length < 2)
            return [];

        var compactQuery = folded
            .Replace("-", string.Empty, StringComparison.Ordinal)
            .Replace("_", string.Empty, StringComparison.Ordinal)
            .Replace(" ", string.Empty, StringComparison.Ordinal);

        var codes = new HashSet<string>(StringComparer.Ordinal);

        foreach (var (alias, code) in AmenityAliases)
        {
            var compactAlias = alias
                .Replace("-", string.Empty, StringComparison.Ordinal)
                .Replace("_", string.Empty, StringComparison.Ordinal)
                .Replace(" ", string.Empty, StringComparison.Ordinal);

            if (compactAlias.Length <= 3 || compactQuery.Length <= 3)
            {
                if (string.Equals(compactAlias, compactQuery, StringComparison.Ordinal))
                {
                    codes.Add(code);
                }
            }
            else if (compactAlias.Contains(compactQuery, StringComparison.Ordinal)
                     || compactQuery.Contains(compactAlias, StringComparison.Ordinal))
            {
                codes.Add(code);
            }
        }

        return [.. codes];
    }

    private static bool IsAliasMatch(string alias, string foldedQuery)
    {
        if (alias.Length <= 3)
        {
            return string.Equals(alias, foldedQuery, StringComparison.Ordinal);
        }

        return alias.StartsWith(foldedQuery, StringComparison.Ordinal)
               || alias.Contains(foldedQuery, StringComparison.Ordinal)
               || (foldedQuery.Length >= 3 && foldedQuery.Contains(alias, StringComparison.Ordinal));
    }
}
