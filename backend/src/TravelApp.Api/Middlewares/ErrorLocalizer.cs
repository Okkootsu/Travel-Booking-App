using System.Text.RegularExpressions;

namespace TravelApp.Api.Middlewares;

internal static class ErrorLocalizer
{
    private static readonly Dictionary<string, string> ExactMessagesTr = new(StringComparer.OrdinalIgnoreCase)
    {
        // Generic ProblemDetails titles & details
        ["Validation Failure"] = "Doğrulama Hatası",
        ["One or more validation errors occurred."] = "Bir veya daha fazla doğrulama hatası oluştu.",
        ["Business Rule Violation"] = "İş Kuralı İhlali",
        ["Domain Rule Violation"] = "Alan Kuralı İhlali",
        ["Unauthorized"] = "Yetkisiz Erişim",
        ["Not Found"] = "Bulunamadı",
        ["Server Error"] = "Sunucu Hatası",
        ["An unexpected server error occurred."] = "Beklenmeyen bir sunucu hatası oluştu.",

        // Auth & Users
        ["Authentication is required."] = "Bu işlem için giriş yapmanız gerekiyor.",
        ["Authentication is required to create a booking."] = "Rezervasyon oluşturmak için giriş yapmanız gerekiyor.",
        ["Authentication is required to cancel a booking."] = "Rezervasyon iptal etmek için giriş yapmanız gerekiyor.",
        ["Authentication is required to complete payment."] = "Ödemeyi tamamlamak için giriş yapmanız gerekiyor.",
        ["Invalid email or password."] = "E-posta veya şifre hatalı.",
        ["Email address is already registered."] = "Bu e-posta adresi zaten kayıtlı.",
        ["Invalid or expired refresh token."] = "Oturum yenileme belirteci geçersiz veya süresi dolmuş.",
        ["Current password is incorrect."] = "Mevcut şifre hatalı.",
        ["Current password is required."] = "Mevcut şifre zorunludur.",
        ["New password must be at least 6 characters."] = "Yeni şifre en az 6 karakter olmalıdır.",
        ["New password must be different from the current password."] = "Yeni şifre mevcut şifreden farklı olmalıdır.",
        ["PreferredCurrency must be a 3-letter ISO 4217 code."] = "Tercih edilen para birimi 3 harfli ISO 4217 kodu olmalıdır.",
        ["First name cannot exceed 100 characters."] = "Ad en fazla 100 karakter olabilir.",
        ["Last name cannot exceed 100 characters."] = "Soyad en fazla 100 karakter olabilir.",
        ["Phone number cannot exceed 40 characters."] = "Telefon numarası en fazla 40 karakter olabilir.",
        ["Email cannot exceed 150 characters."] = "E-posta en fazla 150 karakter olabilir.",
        ["First name is required."] = "Ad zorunludur.",
        ["Last name is required."] = "Soyad zorunludur.",
        ["Email is required."] = "E-posta zorunludur.",
        ["Password is required."] = "Şifre zorunludur.",

        // Common Booking / Hotel / Flight
        ["Contact email is required."] = "İletişim e-postası zorunludur.",
        ["Contact email must be a valid email address."] = "Geçerli bir iletişim e-postası girin.",
        ["Invalid contact email format."] = "Geçersiz iletişim e-posta formatı.",
        ["Contact phone is required."] = "Telefon numarası zorunludur.",
        ["At least one guest is required."] = "En az bir misafir girilmelidir.",
        ["Number of guests cannot exceed total adults and children."] = "Misafir sayısı toplam yetişkin ve çocuk sayısını aşamaz.",
        ["Guest first name is required."] = "Misafir adı zorunludur.",
        ["Guest last name is required."] = "Misafir soyadı zorunludur.",
        ["Check-in date cannot be in the past."] = "Giriş tarihi geçmişte olamaz.",
        ["Check-out date must be after check-in date."] = "Çıkış tarihi giriş tarihinden sonra olmalıdır.",
        ["Stay duration cannot exceed 30 nights."] = "Konaklama süresi en fazla 30 gece olabilir.",
        ["Adults must be between 1 and 20."] = "Yetişkin sayısı 1 ile 20 arasında olmalıdır.",
        ["Children must be between 0 and 10."] = "Çocuk sayısı 0 ile 10 arasında olmalıdır.",
        ["Rooms must be between 1 and 10."] = "Oda sayısı 1 ile 10 arasında olmalıdır.",
        ["Selected offer is no longer available."] = "Seçilen teklif artık müsait değil.",
        ["Selected room offer is no longer available for the requested dates and occupancy."] = "Seçilen oda teklifi belirtilen tarih ve misafir sayısı için artık müsait değil.",
        ["Not enough rooms available for the selected dates."] = "Seçilen tarihler için yeterli oda müsait değil.",
        ["This booking is non-refundable and cannot be cancelled."] = "Bu rezervasyon iade edilemez ve iptal edilemez.",
        ["Cannot cancel a booking on or after the check-in date."] = "Giriş tarihinde veya sonrasında rezervasyon iptal edilemez.",
        ["You are not authorized to cancel this booking."] = "Bu rezervasyonu iptal etme yetkiniz yok.",
        ["You are not authorized to view this booking."] = "Bu rezervasyonu görüntüleme yetkiniz yok.",
        ["You are not authorized to pay for this booking."] = "Bu rezervasyon için ödeme yapma yetkiniz yok.",
        ["Refund processing failed."] = "İade işlemi başarısız oldu.",
        ["Simulated payment failed."] = "Simüle edilen ödeme başarısız oldu.",

        // Flight
        ["Invalid trip type."] = "Geçersiz seyahat türü.",
        ["Invalid origin location type."] = "Geçersiz kalkış noktası türü.",
        ["Invalid destination location type."] = "Geçersiz varış noktası türü.",
        ["Invalid cabin class."] = "Geçersiz kabin sınıfı.",
        ["Origin location is required."] = "Kalkış noktası zorunludur.",
        ["Destination location is required."] = "Varış noktası zorunludur.",
        ["Origin and destination cannot be the same."] = "Kalkış ve varış noktası aynı olamaz.",
        ["Departure date cannot be in the past."] = "Kalkış tarihi geçmişte olamaz.",
        ["Return date is required for round-trip flights."] = "Gidiş-dönüş uçuşlar için dönüş tarihi zorunludur.",
        ["Return date is required for round-trip bookings."] = "Gidiş-dönüş rezervasyonlar için dönüş tarihi zorunludur.",
        ["Return date must be omitted for one-way flights."] = "Tek yön uçuşlarda dönüş tarihi girilmemelidir.",
        ["Return date must be omitted for one-way bookings."] = "Tek yön rezervasyonlarda dönüş tarihi girilmemelidir.",
        ["Return date cannot be earlier than departure date."] = "Dönüş tarihi kalkış tarihinden önce olamaz.",
        ["At least 1 adult passenger is required."] = "En az 1 yetişkin yolcu zorunludur.",
        ["Children count cannot be negative."] = "Çocuk sayısı negatif olamaz.",
        ["Infants count cannot be negative."] = "Bebek sayısı negatif olamaz.",
        ["Number of infants cannot exceed number of adults."] = "Bebek sayısı yetişkin sayısını aşamaz.",
        ["Total passengers cannot exceed 9."] = "Toplam yolcu sayısı 9'u aşamaz.",
        ["At most 9 passengers are allowed."] = "En fazla 9 yolcu eklenebilir.",
        ["At least one passenger is required."] = "En az bir yolcu girilmelidir.",
        ["Passenger first name is required."] = "Yolcu adı zorunludur.",
        ["Passenger last name is required."] = "Yolcu soyadı zorunludur.",
        ["Passenger date of birth is invalid."] = "Yolcu doğum tarihi geçersiz.",
        ["Date of birth is invalid."] = "Doğum tarihi geçersiz.",
        ["Each passenger's date of birth must match their passenger type age group on departure date (Adult 12+, Child 2-11, Infant under 2)."] =
            "Her yolcunun doğum tarihi kalkış tarihindeki yaş grubuyla eşleşmelidir (Yetişkin 12+, Çocuk 2-11, Bebek 0-1).",
        ["Date of birth must match the selected traveler type (Adult 12+, Child 2-11, Infant under 2)."] =
            "Doğum tarihi seçilen yolcu türüyle eşleşmelidir (Yetişkin 12+, Çocuk 2-11, Bebek 0-1).",
        ["Selected flight offer is no longer available."] = "Seçilen uçuş teklifi artık müsait değil.",
        ["Selected flight offer is no longer available for the requested route, dates, or passenger mix."] =
            "Seçilen uçuş teklifi belirtilen rota, tarih veya yolcu sayısı için artık müsait değil.",
        ["Flight offer price has changed since selection."] = "Uçuş teklif fiyatı seçimden sonra değişti.",
        ["This flight fare is non-refundable and cannot be cancelled."] = "Bu uçuş tarifesi iade edilemez ve iptal edilemez.",
        ["Cannot cancel a flight booking on or after departure."] = "Kalkış saatinde veya sonrasında uçuş rezervasyonu iptal edilemez.",
        ["OfferId is required."] = "Teklif kimliği zorunludur.",

        // Saved Passengers / Wishlist / Reviews
        ["You are not authorized to update this traveler."] = "Bu yolcuyu güncelleme yetkiniz yok.",
        ["You are not authorized to delete this traveler."] = "Bu yolcuyu silme yetkiniz yok.",
        ["You are not authorized to remove this wishlist item."] = "Bu favori öğesini kaldırma yetkiniz yok.",
        ["Wishlist note cannot exceed 300 characters."] = "Favori notu en fazla 300 karakter olabilir.",
        ["You can only review your own bookings."] = "Yalnızca kendi rezervasyonlarınızı değerlendirebilirsiniz.",
        ["Only hotel stays can be reviewed."] = "Yalnızca otel konaklamaları değerlendirilebilir.",
        ["Only confirmed bookings can be reviewed."] = "Yalnızca onaylanmış rezervasyonlar değerlendirilebilir.",
        ["You have already reviewed this booking."] = "Bu rezervasyonu zaten değerlendirdiniz.",
        ["You can only edit your own reviews."] = "Yalnızca kendi yorumlarınızı düzenleyebilirsiniz.",
        ["You are not authorized to delete this review."] = "Bu yorumu silme yetkiniz yok.",
        ["Only administrators can moderate reviews."] = "Yorumları yalnızca yöneticiler yönetebilir.",
        ["Rating must be between 1 and 5."] = "Puan 1 ile 5 arasında olmalıdır.",
        ["Review title is required."] = "Yorum başlığı zorunludur.",
        ["Review comment is required."] = "Yorum metni zorunludur.",
        ["Review title cannot exceed 120 characters."] = "Yorum başlığı en fazla 120 karakter olabilir.",
        ["Review comment cannot exceed 2000 characters."] = "Yorum metni en fazla 2000 karakter olabilir.",
        ["Invalid passenger type."] = "Geçersiz yolcu türü.",

        // Admin & Catalog
        ["This account has been suspended."] = "Bu hesap askıya alınmıştır.",
        ["You cannot demote or suspend your own admin account."] = "Kendi yönetici hesabınızın rolünü düşüremez veya askıya alamazsınız.",
        ["Cannot remove or suspend the last active administrator."] = "Son aktif yöneticinin rolü düşürülemez veya hesabı askıya alınamaz.",
        ["Invalid user role."] = "Geçersiz kullanıcı rolü.",
        ["A hotel with this slug already exists."] = "Bu slug değerine sahip bir otel zaten mevcut.",
        ["A destination with this slug already exists."] = "Bu slug değerine sahip bir destinasyon zaten mevcut.",
        ["An airline with this IATA code already exists."] = "Bu IATA koduna sahip bir havayolu zaten mevcut.",
        ["An airport with this IATA code already exists."] = "Bu IATA koduna sahip bir havalimanı zaten mevcut.",
        ["Cannot publish a hotel without at least one active room type."] = "En az bir aktif oda tipi olmadan otel yayınlanamaz.",
        ["Cannot publish a hotel without at least one image."] = "En az bir görsel olmadan otel yayınlanamaz.",
        ["An active hotel must have at least one active room type."] = "Aktif bir otelin en az bir aktif oda tipi olmalıdır.",
        ["Cannot remove the last active room type of an active hotel."] = "Aktif bir otelin son aktif oda tipi silinemez.",
        ["Cannot remove the last image of an active hotel."] = "Aktif bir otelin son görseli silinemez.",
        ["Target hotel status must be Active or Inactive."] = "Hedef otel durumu Aktif veya Pasif olmalıdır."
    };

    private static readonly Regex NotFoundRegex = new(
        @"^Entity ""([^""]+)"" \((.+)\) was not found\.$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly Regex FreeCancelExpiredRegex = new(
        @"^Free cancellation period expired on (.+) UTC\.$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly Regex CannotCancelStatusRegex = new(
        @"^Booking in '([^']+)' status cannot be cancelled\.$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly Regex MaxSavedTravelersRegex = new(
        @"^You can save up to (\d+) travelers\.$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly Regex PendingPaymentStatusRegex = new(
        @"^Payment can only be processed for pending bookings\. Current status: (.+)\.$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly Regex DobMismatchRegex = new(
        @"^Date of birth does not match passenger type '([^']+)' \(Adult 12\+, Child 2-11, Infant under 2\)\.$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    public static bool IsTurkish(HttpContext context)
    {
        var header = context.Request.Headers.AcceptLanguage.ToString();
        if (string.IsNullOrWhiteSpace(header))
            return false;

        var first = header.Split(',')[0].Trim();
        return first.StartsWith("tr", StringComparison.OrdinalIgnoreCase);
    }

    public static string Localize(string message, bool isTurkish)
    {
        if (!isTurkish || string.IsNullOrWhiteSpace(message))
            return message;

        if (ExactMessagesTr.TryGetValue(message, out var translated))
            return translated;

        var m = NotFoundRegex.Match(message);
        if (m.Success)
        {
            var entity = m.Groups[1].Value switch
            {
                "Hotel" => "Otel",
                "RoomType" => "Oda tipi",
                "Booking" => "Rezervasyon",
                "Payment" => "Ödeme",
                "Destination" => "Destinasyon",
                "User" => "Kullanıcı",
                "Review" => "Yorum",
                "SavedPassenger" => "Kayıtlı yolcu",
                "WishlistItem" => "Favori öğesi",
                "Airline" => "Havayolu",
                "Airport" => "Havalimanı",
                "City" => "Şehir",
                _ => m.Groups[1].Value
            };
            return $"{entity} ({m.Groups[2].Value}) bulunamadı.";
        }

        m = FreeCancelExpiredRegex.Match(message);
        if (m.Success)
            return $"Ücretsiz iptal süresi {m.Groups[1].Value} UTC tarihinde sona erdi.";

        m = CannotCancelStatusRegex.Match(message);
        if (m.Success)
            return $"'{m.Groups[1].Value}' durumundaki rezervasyon iptal edilemez.";

        m = MaxSavedTravelersRegex.Match(message);
        if (m.Success)
            return $"En fazla {m.Groups[1].Value} yolcu kaydedebilirsiniz.";

        m = PendingPaymentStatusRegex.Match(message);
        if (m.Success)
            return $"Ödeme yalnızca bekleyen rezervasyonlar için yapılabilir. Mevcut durum: {m.Groups[1].Value}.";

        m = DobMismatchRegex.Match(message);
        if (m.Success)
            return $"Doğum tarihi '{m.Groups[1].Value}' yolcu türüyle eşleşmiyor (Yetişkin 12+, Çocuk 2-11, Bebek 0-1).";

        return message;
    }

    public static IDictionary<string, string[]> LocalizeErrors(
        IDictionary<string, string[]> errors,
        bool isTurkish)
    {
        if (!isTurkish)
            return errors;

        return errors.ToDictionary(
            kv => kv.Key,
            kv => kv.Value.Select(msg => Localize(msg, true)).ToArray());
    }
}
