using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.ToTable("Bookings");

        builder.HasKey(b => b.Id);
        builder.Ignore(b => b.DomainEvents);

        builder.Property(b => b.BookingReference)
            .IsRequired()
            .HasMaxLength(40);

        builder.Property(b => b.UserId)
            .IsRequired();

        builder.Property(b => b.BookingType)
            .IsRequired();

        builder.Property(b => b.Status)
            .IsRequired();

        builder.Property(b => b.ContactEmail)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(b => b.ContactPhone)
            .IsRequired()
            .HasMaxLength(40);

        builder.Property(b => b.SpecialRequests)
            .HasMaxLength(1000);

        builder.Property(b => b.ConfirmedAtUtc);
        builder.Property(b => b.CancelledAtUtc);

        builder.Property(b => b.CancellationReason)
            .HasMaxLength(500);

        builder.OwnsOne(b => b.TotalAmount, money =>
        {
            money.Property(m => m.Amount)
                .HasColumnName("TotalAmount")
                .HasPrecision(18, 2)
                .IsRequired();

            money.Property(m => m.Currency)
                .HasColumnName("TotalCurrency")
                .HasMaxLength(3)
                .IsRequired();
        });

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(b => b.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(b => b.HotelDetail)
            .WithOne()
            .HasForeignKey<HotelBookingDetail>(d => d.BookingId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(b => b.FlightDetail)
            .WithOne()
            .HasForeignKey<FlightBookingDetail>(d => d.BookingId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(b => b.Guests)
            .WithOne()
            .HasForeignKey(g => g.BookingId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(b => b.Guests)
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(b => b.BookingReference)
            .IsUnique();

        builder.HasIndex(b => new { b.UserId, b.CreatedAtUtc });
        builder.HasIndex(b => b.Status);
    }
}
