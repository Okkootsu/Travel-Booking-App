using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.UnitTests;

public class UserProfileAndSocialTests
{
    [Fact]
    public void User_UpdateProfile_ShouldNormalizeAndValidateFields()
    {
        var user = new User("traveler@example.com", "hashed");

        Assert.Equal("USD", user.PreferredCurrency);

        user.UpdateProfile("  Ali  ", "  Yilmaz ", " +905551112233 ", new DateOnly(1992, 5, 10), "eur");

        Assert.Equal("Ali", user.FirstName);
        Assert.Equal("Yilmaz", user.LastName);
        Assert.Equal("+905551112233", user.PhoneNumber);
        Assert.Equal(new DateOnly(1992, 5, 10), user.DateOfBirth);
        Assert.Equal("EUR", user.PreferredCurrency);
        Assert.NotNull(user.UpdatedAtUtc);

        Assert.Throws<DomainException>(() =>
            user.UpdateProfile("Ali", "Yilmaz", null, DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1)), "USD"));

        Assert.Throws<DomainException>(() =>
            user.UpdateProfile("Ali", "Yilmaz", null, null, "EURO"));
    }

    [Fact]
    public void SavedPassenger_ShouldValidateInputsAndToggleDefault()
    {
        var userId = Guid.NewGuid();
        var passenger = new SavedPassenger(
            userId,
            PassengerType.Adult,
            "  Ece ",
            " Kaya ",
            new DateOnly(1995, 3, 20),
            " ece@example.com ",
            true);

        Assert.Equal("Ece", passenger.FirstName);
        Assert.Equal("Kaya", passenger.LastName);
        Assert.Equal("ece@example.com", passenger.Email);
        Assert.True(passenger.IsDefault);

        passenger.SetDefault(false);
        Assert.False(passenger.IsDefault);

        Assert.Throws<DomainException>(() =>
            new SavedPassenger(Guid.Empty, PassengerType.Adult, "Ece", "Kaya", new DateOnly(1995, 3, 20)));

        Assert.Throws<DomainException>(() =>
            new SavedPassenger(userId, PassengerType.Child, "", "Kaya", new DateOnly(2018, 1, 1)));

        Assert.Throws<DomainException>(() =>
            new SavedPassenger(userId, PassengerType.Infant, "Can", "Kaya", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5))));

        var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        Assert.Throws<DomainException>(() =>
            new SavedPassenger(userId, PassengerType.Adult, "Baby", "Kaya", todayUtc.AddYears(-1)));
        Assert.Throws<DomainException>(() =>
            new SavedPassenger(userId, PassengerType.Child, "Teen", "Kaya", todayUtc.AddYears(-15)));
        Assert.Throws<DomainException>(() =>
            new SavedPassenger(userId, PassengerType.Infant, "Toddler", "Kaya", todayUtc.AddYears(-3)));
    }

    [Fact]
    public void WishlistItem_ShouldEnforceHotelOrDestinationInvariant()
    {
        var userId = Guid.NewGuid();
        var hotelId = Guid.NewGuid();
        var destId = Guid.NewGuid();

        var hotelItem = WishlistItem.ForHotel(userId, hotelId, "  Anniversary trip  ");
        Assert.Equal(WishlistItemType.Hotel, hotelItem.ItemType);
        Assert.Equal(hotelId, hotelItem.HotelId);
        Assert.Null(hotelItem.DestinationId);
        Assert.Equal("Anniversary trip", hotelItem.Note);

        var destItem = WishlistItem.ForDestination(userId, destId);
        Assert.Equal(WishlistItemType.Destination, destItem.ItemType);
        Assert.Null(destItem.HotelId);
        Assert.Equal(destId, destItem.DestinationId);

        Assert.Throws<DomainException>(() => WishlistItem.ForHotel(Guid.Empty, hotelId));
        Assert.Throws<DomainException>(() => WishlistItem.ForHotel(userId, Guid.Empty));
        Assert.Throws<DomainException>(() => WishlistItem.ForDestination(userId, Guid.Empty));
        Assert.Throws<DomainException>(() => hotelItem.UpdateNote(new string('a', 301)));
    }

    [Fact]
    public void Review_ShouldValidateBoundsUpdateAndModerate()
    {
        var hotelId = Guid.NewGuid();
        var bookingId = Guid.NewGuid();
        var userId = Guid.NewGuid();

        var review = new Review(hotelId, bookingId, userId, 5, "  Great stay  ", "  Clean rooms and calm street. ");

        Assert.Equal(ReviewStatus.Published, review.Status);
        Assert.Equal("Great stay", review.Title);
        Assert.Equal("Clean rooms and calm street.", review.Comment);

        review.Update(4, "Very good", "Breakfast could start earlier.");
        Assert.Equal(4, review.Rating);
        Assert.Equal("Very good", review.Title);

        review.Moderate(ReviewStatus.Hidden, "Duplicate submission");
        Assert.Equal(ReviewStatus.Hidden, review.Status);
        Assert.Equal("Duplicate submission", review.ModerationNote);

        Assert.Throws<DomainException>(() => new Review(hotelId, bookingId, userId, 0, "Bad", "Invalid rating"));
        Assert.Throws<DomainException>(() => new Review(hotelId, bookingId, userId, 6, "Bad", "Invalid rating"));
        Assert.Throws<DomainException>(() => new Review(hotelId, bookingId, userId, 3, "", "Missing title"));
        Assert.Throws<DomainException>(() => new Review(hotelId, bookingId, userId, 3, "Title", ""));
    }
}
