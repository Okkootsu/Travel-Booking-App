using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations;

public class SavedPassengerConfiguration : IEntityTypeConfiguration<SavedPassenger>
{
    public void Configure(EntityTypeBuilder<SavedPassenger> builder)
    {
        builder.ToTable("SavedPassengers");

        builder.HasKey(p => p.Id);
        builder.Ignore(p => p.DomainEvents);

        builder.Property(p => p.UserId).IsRequired();
        builder.Property(p => p.PassengerType).IsRequired();

        builder.Property(p => p.FirstName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.LastName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.DateOfBirth).IsRequired();

        builder.Property(p => p.Email)
            .HasMaxLength(150);

        builder.Property(p => p.IsDefault).IsRequired();

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(p => p.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(p => p.UserId);
    }
}
