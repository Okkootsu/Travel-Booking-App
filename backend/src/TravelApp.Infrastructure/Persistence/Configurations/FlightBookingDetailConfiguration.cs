using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class FlightBookingDetailConfiguration : IEntityTypeConfiguration<FlightBookingDetail>
{
    public void Configure(EntityTypeBuilder<FlightBookingDetail> builder)
    {
        builder.ToTable("FlightBookingDetails");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();

        builder.Property(d => d.BookingId).IsRequired();
        builder.Property(d => d.TripType).IsRequired();
        builder.Property(d => d.CabinClass).IsRequired();

        builder.Property(d => d.ProviderCode)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(d => d.OfferId)
            .IsRequired()
            .HasMaxLength(300);

        builder.Property(d => d.DemoTicketReference)
            .HasMaxLength(40);

        builder.Property(d => d.OriginAirportCode)
            .IsRequired()
            .HasMaxLength(3);

        builder.Property(d => d.OriginCityName)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(d => d.DestinationAirportCode)
            .IsRequired()
            .HasMaxLength(3);

        builder.Property(d => d.DestinationCityName)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(d => d.DepartureAtUtc).IsRequired();
        builder.Property(d => d.ReturnDepartureAtUtc);

        builder.Property(d => d.PrimaryAirlineCode)
            .IsRequired()
            .HasMaxLength(2);

        builder.Property(d => d.PrimaryAirlineName)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(d => d.PassengerCount).IsRequired();
        builder.Property(d => d.OutboundStops).IsRequired();

        builder.OwnsOne(d => d.FareDetails, fare =>
        {
            fare.Property(f => f.FareType)
                .HasColumnName("FareType")
                .IsRequired();

            fare.Property(f => f.FareFamilyName)
                .HasColumnName("FareFamilyName")
                .IsRequired()
                .HasMaxLength(80);

            fare.Property(f => f.IsRefundable)
                .HasColumnName("FareIsRefundable")
                .IsRequired();

            fare.Property(f => f.FreeCancellationHoursBeforeDeparture)
                .HasColumnName("FreeCancellationHoursBeforeDeparture");

            fare.Property(f => f.RefundPenaltyPercentage)
                .HasColumnName("RefundPenaltyPercentage")
                .HasPrecision(5, 2)
                .IsRequired();

            fare.Property(f => f.IsChangeable)
                .HasColumnName("FareIsChangeable")
                .IsRequired();

            fare.Property(f => f.SeatSelectionIncluded)
                .HasColumnName("SeatSelectionIncluded")
                .IsRequired();
        });

        builder.OwnsOne(d => d.BaseFare, money =>
        {
            money.Property(m => m.Amount)
                .HasColumnName("BaseFareAmount")
                .HasPrecision(18, 2)
                .IsRequired();

            money.Property(m => m.Currency)
                .HasColumnName("BaseFareCurrency")
                .HasMaxLength(3)
                .IsRequired();
        });

        builder.OwnsOne(d => d.TaxesAndFees, money =>
        {
            money.Property(m => m.Amount)
                .HasColumnName("TaxesAndFeesAmount")
                .HasPrecision(18, 2)
                .IsRequired();

            money.Property(m => m.Currency)
                .HasColumnName("TaxesAndFeesCurrency")
                .HasMaxLength(3)
                .IsRequired();
        });

        builder.OwnsOne(d => d.TotalPrice, money =>
        {
            money.Property(m => m.Amount)
                .HasColumnName("TotalPriceAmount")
                .HasPrecision(18, 2)
                .IsRequired();

            money.Property(m => m.Currency)
                .HasColumnName("TotalPriceCurrency")
                .HasMaxLength(3)
                .IsRequired();
        });

        builder.HasMany(d => d.Passengers)
            .WithOne()
            .HasForeignKey(p => p.FlightBookingDetailId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(d => d.Passengers)
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.OwnsMany(d => d.Itineraries, it =>
        {
            it.ToTable("BookedItineraries");
            it.WithOwner().HasForeignKey("FlightBookingDetailId");

            it.Property<int>("Id");
            it.HasKey("Id");

            it.Property(i => i.ItineraryOrder).IsRequired();
            it.Property(i => i.Direction).IsRequired();
            it.Property(i => i.TotalDurationMinutes).IsRequired();
            it.Property(i => i.StopsCount).IsRequired();

            it.HasIndex("FlightBookingDetailId", "ItineraryOrder").IsUnique();

            it.OwnsMany(i => i.Segments, seg =>
            {
                seg.ToTable("BookedSegments");
                seg.WithOwner().HasForeignKey("BookedItineraryId");

                seg.Property<int>("Id");
                seg.HasKey("Id");

                seg.Property(s => s.SegmentOrder).IsRequired();
                seg.Property(s => s.MarketingAirlineCode).IsRequired().HasMaxLength(2);
                seg.Property(s => s.MarketingAirlineName).IsRequired().HasMaxLength(150);
                seg.Property(s => s.OperatingAirlineCode).HasMaxLength(2);
                seg.Property(s => s.OperatingAirlineName).HasMaxLength(150);
                seg.Property(s => s.FlightNumber).IsRequired().HasMaxLength(20);
                seg.Property(s => s.OriginAirportCode).IsRequired().HasMaxLength(3);
                seg.Property(s => s.OriginAirportName).IsRequired().HasMaxLength(180);
                seg.Property(s => s.OriginCityName).IsRequired().HasMaxLength(120);
                seg.Property(s => s.DestinationAirportCode).IsRequired().HasMaxLength(3);
                seg.Property(s => s.DestinationAirportName).IsRequired().HasMaxLength(180);
                seg.Property(s => s.DestinationCityName).IsRequired().HasMaxLength(120);
                seg.Property(s => s.DepartureAtUtc).IsRequired();
                seg.Property(s => s.ArrivalAtUtc).IsRequired();
                seg.Property(s => s.DurationMinutes).IsRequired();
                seg.Property(s => s.CabinClass).IsRequired();
                seg.Property(s => s.AircraftType).HasMaxLength(60);

                seg.HasIndex("BookedItineraryId", "SegmentOrder").IsUnique();
            });

            it.Navigation(i => i.Segments).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        builder.Navigation(d => d.Itineraries).UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.OwnsMany(d => d.BaggageAllowances, bag =>
        {
            bag.ToTable("BookedBaggageAllowances");
            bag.WithOwner().HasForeignKey("FlightBookingDetailId");

            bag.Property<int>("Id");
            bag.HasKey("Id");

            bag.Property(b => b.Type).IsRequired();
            bag.Property(b => b.Quantity).IsRequired();
            bag.Property(b => b.MaxWeightKg);
            bag.Property(b => b.Description).HasMaxLength(200);

            bag.HasIndex("FlightBookingDetailId", "Type").IsUnique();
        });

        builder.Navigation(d => d.BaggageAllowances).UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.OwnsMany(d => d.PassengerFares, pf =>
        {
            pf.ToTable("BookedPassengerFares");
            pf.WithOwner().HasForeignKey("FlightBookingDetailId");

            pf.Property<int>("Id");
            pf.HasKey("Id");

            pf.Property(f => f.PassengerType).IsRequired();
            pf.Property(f => f.Count).IsRequired();

            pf.OwnsOne(f => f.UnitBaseFare, money =>
            {
                money.Property(m => m.Amount)
                    .HasColumnName("UnitBaseFareAmount")
                    .HasPrecision(18, 2)
                    .IsRequired();

                money.Property(m => m.Currency)
                    .HasColumnName("UnitBaseFareCurrency")
                    .HasMaxLength(3)
                    .IsRequired();
            });

            pf.OwnsOne(f => f.UnitTaxesAndFees, money =>
            {
                money.Property(m => m.Amount)
                    .HasColumnName("UnitTaxesAndFeesAmount")
                    .HasPrecision(18, 2)
                    .IsRequired();

                money.Property(m => m.Currency)
                    .HasColumnName("UnitTaxesAndFeesCurrency")
                    .HasMaxLength(3)
                    .IsRequired();
            });

            pf.OwnsOne(f => f.UnitTotal, money =>
            {
                money.Property(m => m.Amount)
                    .HasColumnName("UnitTotalAmount")
                    .HasPrecision(18, 2)
                    .IsRequired();

                money.Property(m => m.Currency)
                    .HasColumnName("UnitTotalCurrency")
                    .HasMaxLength(3)
                    .IsRequired();
            });

            pf.OwnsOne(f => f.LineTotal, money =>
            {
                money.Property(m => m.Amount)
                    .HasColumnName("LineTotalAmount")
                    .HasPrecision(18, 2)
                    .IsRequired();

                money.Property(m => m.Currency)
                    .HasColumnName("LineTotalCurrency")
                    .HasMaxLength(3)
                    .IsRequired();
            });

            pf.HasIndex("FlightBookingDetailId", "PassengerType").IsUnique();
        });

        builder.Navigation(d => d.PassengerFares).UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(d => d.BookingId).IsUnique();
        builder.HasIndex(d => d.DepartureAtUtc);
    }
}
