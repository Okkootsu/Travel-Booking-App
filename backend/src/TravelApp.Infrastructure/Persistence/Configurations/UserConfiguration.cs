using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Configurations
{
    public class UserConfiguration : IEntityTypeConfiguration<User>
    {
        public void Configure(EntityTypeBuilder<User> builder)
        {
            builder.ToTable("Users");

            builder.HasKey(u => u.Id);
            
            builder.Property(u => u.Email)
                .IsRequired()
                .HasMaxLength(150);
            
            builder.HasIndex(u => u.Email)
                .IsUnique();
            
            builder.Property(u => u.PasswordHash)
                .IsRequired();
            
            builder.Property(u => u.Role)
                .IsRequired();
            
            builder.Property(u => u.RefreshToken)
                .HasMaxLength(256);
            
            builder.Property(u => u.RefreshTokenExpiryTimeUtc);

            builder.Property(u => u.FirstName)
                .HasMaxLength(100);

            builder.Property(u => u.LastName)
                .HasMaxLength(100);

            builder.Property(u => u.PhoneNumber)
                .HasMaxLength(40);

            builder.Property(u => u.DateOfBirth);

            builder.Property(u => u.PreferredCurrency)
                .IsRequired()
                .HasMaxLength(3)
                .HasDefaultValue("USD");

            builder.Property(u => u.IsActive)
                .IsRequired()
                .HasDefaultValue(true);
        }
    }
}