using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Infrastructure.Persistence;
using TravelApp.Infrastructure.Persistence.Repositories;
using TravelApp.Infrastructure.Persistence.Seed;
using TravelApp.Infrastructure.Providers.Mock;

namespace TravelApp.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
        {
            var connectionString = configuration.GetConnectionString("DefaultConnection");

            services.AddDbContext<ApplicationDbContext>(options =>
                options.UseNpgsql(connectionString));

            // Sözleşmelerin somut sınıflarla eşleştirilmesi
            services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<ApplicationDbContext>());
            services.AddScoped<IUserRepository, UserRepository>();
            services.AddScoped<IHotelReadRepository, HotelReadRepository>();
            services.AddScoped<IFlightCatalogReadRepository, FlightCatalogReadRepository>();
            services.AddScoped<IBookingRepository, BookingRepository>();
            services.AddScoped<IPaymentRepository, PaymentRepository>();
            services.AddScoped<ISavedPassengerRepository, SavedPassengerRepository>();
            services.AddScoped<IWishlistRepository, WishlistRepository>();
            services.AddScoped<IReviewRepository, ReviewRepository>();
            services.AddScoped<IAdminReadRepository, AdminReadRepository>();
            services.AddScoped<IAdminCatalogRepository, AdminCatalogRepository>();
            services.AddScoped<AccommodationDataSeeder>();
            services.AddScoped<FlightCatalogDataSeeder>();
            services.AddScoped<AdminUserDataSeeder>();

            var hotelProviderMode = configuration["HotelProvider:Mode"] ?? "Mock";
            if (!string.Equals(hotelProviderMode, "Mock", StringComparison.OrdinalIgnoreCase))
            {
                throw new NotSupportedException($"HotelProvider mode '{hotelProviderMode}' is not supported.");
            }

            services.AddScoped<IHotelOfferProvider, MockHotelOfferProvider>();

            var flightProviderMode = configuration["FlightProvider:Mode"] ?? "Mock";
            if (!string.Equals(flightProviderMode, "Mock", StringComparison.OrdinalIgnoreCase))
            {
                throw new NotSupportedException($"FlightProvider mode '{flightProviderMode}' is not supported.");
            }

            services.AddScoped<IFlightOfferProvider, MockFlightOfferProvider>();

            var paymentProviderMode = configuration["PaymentProvider:Mode"] ?? "Mock";
            if (!string.Equals(paymentProviderMode, "Mock", StringComparison.OrdinalIgnoreCase))
            {
                throw new NotSupportedException($"PaymentProvider mode '{paymentProviderMode}' is not supported.");
            }

            services.AddScoped<IPaymentProvider, MockPaymentProvider>();
            
            // Güvenlik servisleri
            services.AddSingleton<IPasswordHasher, Services.PasswordHasher>();
            services.AddSingleton<IJwtTokenGenerator, Services.JwtTokenGenerator>();

            return services;
        }
    }
}