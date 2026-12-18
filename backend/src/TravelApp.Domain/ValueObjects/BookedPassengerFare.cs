using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.ValueObjects;

public sealed record BookedPassengerFare
{
    public PassengerType PassengerType { get; private set; }
    public int Count { get; private set; }
    public Money UnitBaseFare { get; private set; } = null!;
    public Money UnitTaxesAndFees { get; private set; } = null!;
    public Money UnitTotal { get; private set; } = null!;
    public Money LineTotal { get; private set; } = null!;

    private BookedPassengerFare() { }

    private BookedPassengerFare(
        PassengerType passengerType,
        int count,
        Money unitBaseFare,
        Money unitTaxesAndFees,
        Money unitTotal,
        Money lineTotal)
    {
        PassengerType = passengerType;
        Count = count;
        UnitBaseFare = unitBaseFare;
        UnitTaxesAndFees = unitTaxesAndFees;
        UnitTotal = unitTotal;
        LineTotal = lineTotal;
    }

    public static BookedPassengerFare Create(
        PassengerType passengerType,
        int count,
        Money unitBaseFare,
        Money unitTaxesAndFees,
        Money unitTotal,
        Money lineTotal)
    {
        if (!Enum.IsDefined(passengerType))
            throw new DomainException("Invalid passenger type.");

        if (count < 1)
            throw new DomainException("Passenger fare count must be at least 1.");

        var baseFareCopy = (unitBaseFare ?? throw new DomainException("UnitBaseFare is required.")).Copy();
        var taxesCopy = (unitTaxesAndFees ?? throw new DomainException("UnitTaxesAndFees is required.")).Copy();
        var unitTotalCopy = (unitTotal ?? throw new DomainException("UnitTotal is required.")).Copy();
        var lineTotalCopy = (lineTotal ?? throw new DomainException("LineTotal is required.")).Copy();

        if (unitTotalCopy != baseFareCopy.Add(taxesCopy))
            throw new DomainException("UnitTotal must equal UnitBaseFare + UnitTaxesAndFees.");

        if (lineTotalCopy != unitTotalCopy.Multiply(count))
            throw new DomainException("LineTotal must equal UnitTotal * Count.");

        return new BookedPassengerFare(
            passengerType,
            count,
            baseFareCopy,
            taxesCopy,
            unitTotalCopy,
            lineTotalCopy);
    }

    public BookedPassengerFare Copy() =>
        new(
            PassengerType,
            Count,
            UnitBaseFare.Copy(),
            UnitTaxesAndFees.Copy(),
            UnitTotal.Copy(),
            LineTotal.Copy());
}
