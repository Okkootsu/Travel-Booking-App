using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.ValueObjects;

public sealed record BookedBaggageAllowance
{
    public BaggageType Type { get; private set; }
    public int Quantity { get; private set; }
    public int? MaxWeightKg { get; private set; }
    public string? Description { get; private set; }

    private BookedBaggageAllowance() { }

    private BookedBaggageAllowance(
        BaggageType type,
        int quantity,
        int? maxWeightKg,
        string? description)
    {
        Type = type;
        Quantity = quantity;
        MaxWeightKg = maxWeightKg;
        Description = description;
    }

    public static BookedBaggageAllowance Create(
        BaggageType type,
        int quantity,
        int? maxWeightKg = null,
        string? description = null)
    {
        if (!Enum.IsDefined(type))
            throw new DomainException("Invalid baggage type.");

        if (quantity < 0)
            throw new DomainException("Baggage quantity cannot be negative.");

        if (maxWeightKg is <= 0)
            throw new DomainException("Baggage MaxWeightKg must be positive when specified.");

        return new BookedBaggageAllowance(
            type,
            quantity,
            maxWeightKg,
            string.IsNullOrWhiteSpace(description) ? null : description.Trim());
    }

    public BookedBaggageAllowance Copy() =>
        new(Type, Quantity, MaxWeightKg, Description);
}
