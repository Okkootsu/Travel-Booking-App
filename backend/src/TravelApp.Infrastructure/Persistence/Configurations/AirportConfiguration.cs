using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class AirportConfiguration : IEntityTypeConfiguration<Airport>
{
    public void Configure(EntityTypeBuilder<Airport> builder)
    {
        builder.ToTable("Airports");

        builder.HasKey(a => a.Id);
        builder.Ignore(a => a.DomainEvents);

        builder.Property(a => a.CityId)
            .IsRequired();

        builder.Property(a => a.Name)
            .IsRequired()
            .HasMaxLength(180);

        builder.Property(a => a.IataCode)
            .IsRequired()
            .HasMaxLength(3);

        builder.Property(a => a.IcaoCode)
            .HasMaxLength(4);

        builder.Property(a => a.TimeZoneId)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(a => a.IsActive)
            .IsRequired();

        builder.OwnsOne(a => a.Location, loc =>
        {
            loc.Property(l => l.Latitude)
                .HasColumnName("Latitude")
                .IsRequired();

            loc.Property(l => l.Longitude)
                .HasColumnName("Longitude")
                .IsRequired();
        });

        builder.HasOne<City>()
            .WithMany()
            .HasForeignKey(a => a.CityId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(a => a.IataCode).IsUnique();
        builder.HasIndex(a => a.IcaoCode)
            .IsUnique()
            .HasFilter("\"IcaoCode\" IS NOT NULL");
        builder.HasIndex(a => new { a.CityId, a.IsActive });
    }
}
