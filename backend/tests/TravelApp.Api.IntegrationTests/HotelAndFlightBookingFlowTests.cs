using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TravelApp.Api.IntegrationTests.Infrastructure;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.IntegrationTests;

[Collection("VoyagoApi")]
public class HotelAndFlightBookingFlowTests
{
    private readonly VoyagoApiFactory _factory;

    public HotelAndFlightBookingFlowTests(VoyagoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task HotelBooking_Payment_Review_Moderation_And_Cancel_ShouldPersistEndToEnd()
    {
        var email = $"hotel-flow-{Guid.NewGuid():N}@voyago.test";
        var auth = await _factory.RegisterAndGetTokenAsync(email, "SecurePass123!");
        using var client = _factory.CreateAuthenticatedClient(auth.AccessToken);

        var checkIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30));
        var checkOut = checkIn.AddDays(2);

        // 1. Search hotel
        var searchJson = await client.GetFromJsonAsync<JsonElement>(
            $"/api/hotels/search?destination=rome&checkIn={checkIn:yyyy-MM-dd}&checkOut={checkOut:yyyy-MM-dd}&adults=2&rooms=1");
        var hotelId = searchJson.GetProperty("items")[0].GetProperty("id").GetGuid();

        // 2. Pick a refundable room offer (fall back to first offer)
        var offersJson = await client.GetFromJsonAsync<JsonElement>(
            $"/api/hotels/{hotelId}/room-offers?checkIn={checkIn:yyyy-MM-dd}&checkOut={checkOut:yyyy-MM-dd}&adults=2&rooms=1");
        var chosenOffer = offersJson.EnumerateArray()
            .FirstOrDefault(o => o.GetProperty("ratePlanCode").GetString()!.StartsWith("FLEX", StringComparison.OrdinalIgnoreCase));
        if (chosenOffer.ValueKind == JsonValueKind.Undefined)
        {
            chosenOffer = offersJson[0];
        }

        // 3. Create hotel booking
        var createRes = await client.PostAsJsonAsync("/api/bookings/hotel", new
        {
            hotelId,
            roomTypeId = chosenOffer.GetProperty("roomTypeId").GetGuid(),
            ratePlanCode = chosenOffer.GetProperty("ratePlanCode").GetString(),
            offerId = chosenOffer.GetProperty("offerId").GetString(),
            checkIn = checkIn.ToString("yyyy-MM-dd"),
            checkOut = checkOut.ToString("yyyy-MM-dd"),
            adults = 2,
            children = 0,
            rooms = 1,
            contactEmail = email,
            contactPhone = "+905551234567",
            specialRequests = "Quiet room",
            guests = new[]
            {
                new { firstName = "Deniz", lastName = "Kaya", email, isPrimary = true }
            }
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var booking = await createRes.Content.ReadFromJsonAsync<JsonElement>();
        var bookingId = booking.GetProperty("id").GetGuid();

        // 4. Complete simulated payment (Success)
        var payRes = await client.PostAsJsonAsync("/api/payments/checkout", new
        {
            bookingId,
            scenario = DemoPaymentScenario.Success
        });
        Assert.Equal(HttpStatusCode.OK, payRes.StatusCode);
        var payment = await payRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal((int)PaymentStatus.Succeeded, payment.GetProperty("status").GetInt32());

        // 5. Post verified review
        var reviewRes = await client.PostAsJsonAsync("/api/reviews", new
        {
            bookingId,
            rating = 5,
            title = "Clean and central",
            comment = "Comfortable rooms and fast check-in."
        });
        Assert.Equal(HttpStatusCode.Created, reviewRes.StatusCode);
        var review = await reviewRes.Content.ReadFromJsonAsync<JsonElement>();
        var reviewId = review.GetProperty("id").GetGuid();

        // 6. Admin hides review via moderation endpoint
        var adminAuth = await _factory.LoginAsync(VoyagoApiFactory.SeedAdminEmail, VoyagoApiFactory.SeedAdminPassword);
        using var adminClient = _factory.CreateAuthenticatedClient(adminAuth.AccessToken);
        var modRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/reviews/{reviewId}/moderate",
            new { status = ReviewStatus.Hidden, moderationNote = "Integration test check" });
        Assert.Equal(HttpStatusCode.NoContent, modRes.StatusCode);

        // 7. Cancel confirmed booking
        var cancelRes = await client.PostAsJsonAsync(
            $"/api/bookings/{bookingId}/cancel",
            new { reason = "Changed travel dates" });
        Assert.Equal(HttpStatusCode.OK, cancelRes.StatusCode);
        var cancelJson = await cancelRes.Content.ReadFromJsonAsync<JsonElement>();
        var cancelledStatus = cancelJson.GetProperty("status").GetInt32();
        Assert.True(cancelledStatus is (int)BookingStatus.Refunded or (int)BookingStatus.Cancelled);
    }

    [Fact]
    public async Task FlightBooking_Verify_And_Payment_ShouldIssueDemoEticket()
    {
        var email = $"flight-flow-{Guid.NewGuid():N}@voyago.test";
        var auth = await _factory.RegisterAndGetTokenAsync(email, "SecurePass123!");
        using var client = _factory.CreateAuthenticatedClient(auth.AccessToken);

        var depDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(25));
        var searchJson = await client.GetFromJsonAsync<JsonElement>(
            $"/api/flights/search?tripType=1&originType=1&originCode=IST&destinationType=1&destinationCode=LON&departureDate={depDate:yyyy-MM-dd}&adults=1&cabinClass=1");
        var offer = searchJson.GetProperty("items")[0];
        var offerId = offer.GetProperty("offerId").GetString()!;
        var totalAmount = offer.GetProperty("totalPrice").GetProperty("amount").GetDecimal();
        var currency = offer.GetProperty("totalPrice").GetProperty("currency").GetString()!;

        var verifyRes = await client.PostAsJsonAsync("/api/flights/offers/verify", new
        {
            offerId,
            criteria = new
            {
                tripType = TripType.OneWay,
                originType = FlightLocationType.City,
                originCode = "IST",
                destinationType = FlightLocationType.City,
                destinationCode = "LON",
                departureDate = depDate.ToString("yyyy-MM-dd"),
                returnDate = (string?)null,
                adults = 1,
                children = 0,
                infants = 0,
                cabinClass = CabinClass.Economy
            },
            expectedTotalAmount = totalAmount,
            expectedCurrency = currency
        });
        Assert.Equal(HttpStatusCode.OK, verifyRes.StatusCode);

        var createRes = await client.PostAsJsonAsync("/api/bookings/flight", new
        {
            offerId,
            tripType = TripType.OneWay,
            originType = FlightLocationType.City,
            originCode = "IST",
            destinationType = FlightLocationType.City,
            destinationCode = "LON",
            departureDate = depDate.ToString("yyyy-MM-dd"),
            returnDate = (string?)null,
            cabinClass = CabinClass.Economy,
            expectedTotalAmount = totalAmount,
            expectedCurrency = currency,
            contactEmail = email,
            contactPhone = "+905559876543",
            specialRequests = (string?)null,
            passengers = new[]
            {
                new
                {
                    passengerType = PassengerType.Adult,
                    firstName = "Ece",
                    lastName = "Demir",
                    dateOfBirth = "1994-06-15",
                    email,
                    isPrimary = true
                }
            }
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var booking = await createRes.Content.ReadFromJsonAsync<JsonElement>();
        var bookingId = booking.GetProperty("id").GetGuid();

        var payRes = await client.PostAsJsonAsync("/api/payments/checkout", new
        {
            bookingId,
            scenario = DemoPaymentScenario.Success
        });
        Assert.Equal(HttpStatusCode.OK, payRes.StatusCode);

        var confirmed = await client.GetFromJsonAsync<JsonElement>($"/api/bookings/{bookingId}");
        Assert.Equal((int)BookingStatus.Confirmed, confirmed.GetProperty("status").GetInt32());
        var eticket = confirmed.GetProperty("flightDetail").GetProperty("demoTicketReference").GetString();
        Assert.False(string.IsNullOrWhiteSpace(eticket));
        Assert.StartsWith("ETKT-", eticket);
    }
}
