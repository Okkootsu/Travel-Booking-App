using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class HotelBookingDetailConfiguration : IEntityTypeConfiguration<HotelBookingDetail>
{
    public void Configure(EntityTypeBuilder<HotelBookingDetail> builder)
    {
        builder.ToTable("HotelBookings");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();

        builder.Property(d => d.BookingId).IsRequired();
        builder.Property(d => d.HotelId).IsRequired();
        builder.Property(d => d.RoomTypeId).IsRequired();
        builder.Property(d => d.Adults).IsRequired();
        builder.Property(d => d.Children).IsRequired();
        builder.Property(d => d.Rooms).IsRequired();

        builder.Property(d => d.HotelNameSnapshot)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(d => d.HotelAddressSnapshot)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(d => d.RoomTypeNameSnapshot)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(d => d.RatePlanCodeSnapshot)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(d => d.RatePlanNameSnapshot)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(d => d.MealPlanSnapshot).IsRequired();

        builder.Property(d => d.ProviderCode)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(d => d.OfferId)
            .IsRequired()
            .HasMaxLength(250);

        builder.OwnsOne(d => d.StayDates, sd =>
        {
            sd.Property(s => s.CheckIn)
                .HasColumnName("CheckIn")
                .IsRequired();

            sd.Property(s => s.CheckOut)
                .HasColumnName("CheckOut")
                .IsRequired();

            sd.HasIndex(s => new { s.CheckIn, s.CheckOut });
        });

        builder.OwnsOne(d => d.CancellationPolicy, cp =>
        {
            cp.Property(c => c.Type)
                .HasColumnName("CancellationType")
                .IsRequired();

            cp.Property(c => c.FreeCancellationDaysBeforeCheckIn)
                .HasColumnName("FreeCancellationDaysBeforeCheckIn");

            cp.Property(c => c.PenaltyPercentage)
                .HasColumnName("CancellationPenaltyPercentage")
                .HasPrecision(5, 2);
        });

        builder.OwnsOne(d => d.BaseSubtotal, money =>
        {
            money.Property(m => m.Amount)
                .HasColumnName("BaseSubtotalAmount")
                .HasPrecision(18, 2)
                .IsRequired();

            money.Property(m => m.Currency)
                .HasColumnName("BaseSubtotalCurrency")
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

        builder.HasOne<Hotel>()
            .WithMany()
            .HasForeignKey(d => d.HotelId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<RoomType>()
            .WithMany()
            .HasForeignKey(d => d.RoomTypeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(d => d.BookingId).IsUnique();
        builder.HasIndex(d => d.RoomTypeId);
    }
}
