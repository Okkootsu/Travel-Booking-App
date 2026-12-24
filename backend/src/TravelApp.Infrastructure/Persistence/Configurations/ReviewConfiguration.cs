using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class ReviewConfiguration : IEntityTypeConfiguration<Review>
{
    public void Configure(EntityTypeBuilder<Review> builder)
    {
        builder.ToTable("Reviews");

        builder.HasKey(r => r.Id);
        builder.Ignore(r => r.DomainEvents);

        builder.Property(r => r.HotelId).IsRequired();
        builder.Property(r => r.BookingId).IsRequired();
        builder.Property(r => r.UserId).IsRequired();
        builder.Property(r => r.Rating).IsRequired();

        builder.Property(r => r.Title)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(r => r.Comment)
            .IsRequired()
            .HasMaxLength(2000);

        builder.Property(r => r.Status).IsRequired();

        builder.Property(r => r.ModerationNote)
            .HasMaxLength(500);

        builder.HasOne<Hotel>()
            .WithMany()
            .HasForeignKey(r => r.HotelId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Booking>()
            .WithMany()
            .HasForeignKey(r => r.BookingId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(r => r.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(r => r.BookingId).IsUnique();
        builder.HasIndex(r => new { r.HotelId, r.Status, r.CreatedAtUtc });
        builder.HasIndex(r => r.UserId);
    }
}
