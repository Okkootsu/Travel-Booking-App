using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class WishlistItemConfiguration : IEntityTypeConfiguration<WishlistItem>
{
    public void Configure(EntityTypeBuilder<WishlistItem> builder)
    {
        builder.ToTable("WishlistItems");

        builder.HasKey(w => w.Id);
        builder.Ignore(w => w.DomainEvents);

        builder.Property(w => w.UserId).IsRequired();
        builder.Property(w => w.ItemType).IsRequired();
        builder.Property(w => w.HotelId);
        builder.Property(w => w.DestinationId);

        builder.Property(w => w.Note)
            .HasMaxLength(300);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(w => w.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Hotel>()
            .WithMany()
            .HasForeignKey(w => w.HotelId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Destination>()
            .WithMany()
            .HasForeignKey(w => w.DestinationId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(w => new { w.UserId, w.HotelId })
            .IsUnique()
            .HasFilter("\"HotelId\" IS NOT NULL");

        builder.HasIndex(w => new { w.UserId, w.DestinationId })
            .IsUnique()
            .HasFilter("\"DestinationId\" IS NOT NULL");

        builder.HasIndex(w => new { w.UserId, w.CreatedAtUtc });
    }
}
