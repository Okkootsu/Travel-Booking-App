using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class AirlineConfiguration : IEntityTypeConfiguration<Airline>
{
    public void Configure(EntityTypeBuilder<Airline> builder)
    {
        builder.ToTable("Airlines");

        builder.HasKey(a => a.Id);
        builder.Ignore(a => a.DomainEvents);

        builder.Property(a => a.Name)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(a => a.IataCode)
            .IsRequired()
            .HasMaxLength(2);

        builder.Property(a => a.IcaoCode)
            .HasMaxLength(3);

        builder.Property(a => a.LogoUrl)
            .HasMaxLength(500);

        builder.Property(a => a.IsActive)
            .IsRequired();

        builder.HasIndex(a => a.IataCode).IsUnique();
        builder.HasIndex(a => a.IcaoCode)
            .IsUnique()
            .HasFilter("\"IcaoCode\" IS NOT NULL");
    }
}
