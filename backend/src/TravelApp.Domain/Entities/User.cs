using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities
{
    public class User : BaseEntity
    {
        public string Email { get; private set; } = null!;
        public string PasswordHash { get; private set; } = null!;
        public UserRole Role { get; private set; }
        public string? RefreshToken { get; private set; }
        public DateTime? RefreshTokenExpiryTimeUtc { get; private set; }

        public string? FirstName { get; private set; }
        public string? LastName { get; private set; }
        public string? PhoneNumber { get; private set; }
        public DateOnly? DateOfBirth { get; private set; }
        public string PreferredCurrency { get; private set; } = "USD";
        public bool IsActive { get; private set; } = true;

        private User() { }

        public User(string email, string passwordHash, UserRole role = UserRole.User)
        {
            Email = email;
            PasswordHash = passwordHash;
            Role = role;
            PreferredCurrency = "USD";
            IsActive = true;
        }

        public void ChangeRole(UserRole role)
        {
            if (!Enum.IsDefined(role))
                throw new DomainException("Invalid user role.");

            Role = role;
            UpdatedAtUtc = DateTime.UtcNow;
        }

        public void SetActive(bool isActive)
        {
            IsActive = isActive;
            if (!isActive)
            {
                RefreshToken = null;
                RefreshTokenExpiryTimeUtc = null;
            }
            UpdatedAtUtc = DateTime.UtcNow;
        }

        public void SetRefreshToken(string refreshToken, DateTime expiryTimeUtc)
        {
            RefreshToken = refreshToken;
            RefreshTokenExpiryTimeUtc = expiryTimeUtc;
            UpdatedAtUtc = DateTime.UtcNow;
        }

        public void RevokeRefreshToken()
        {
            RefreshToken = null;
            RefreshTokenExpiryTimeUtc = null;
            UpdatedAtUtc = DateTime.UtcNow;
        }

        public void UpdatePassword(string newPasswordHash)
        {
            PasswordHash = newPasswordHash;
            UpdatedAtUtc = DateTime.UtcNow;
        }

        public void UpdateProfile(
            string? firstName,
            string? lastName,
            string? phoneNumber,
            DateOnly? dateOfBirth,
            string? preferredCurrency)
        {
            var normalizedFirst = string.IsNullOrWhiteSpace(firstName) ? null : firstName.Trim();
            var normalizedLast = string.IsNullOrWhiteSpace(lastName) ? null : lastName.Trim();
            var normalizedPhone = string.IsNullOrWhiteSpace(phoneNumber) ? null : phoneNumber.Trim();

            if (normalizedFirst is { Length: > 100 })
                throw new DomainException("First name cannot exceed 100 characters.");

            if (normalizedLast is { Length: > 100 })
                throw new DomainException("Last name cannot exceed 100 characters.");

            if (normalizedPhone is { Length: > 40 })
                throw new DomainException("Phone number cannot exceed 40 characters.");

            if (dateOfBirth.HasValue)
            {
                var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
                if (dateOfBirth.Value > todayUtc || dateOfBirth.Value < new DateOnly(1900, 1, 1))
                    throw new DomainException("Date of birth is invalid.");
            }

            var normalizedCurrency = string.IsNullOrWhiteSpace(preferredCurrency)
                ? PreferredCurrency
                : preferredCurrency.Trim().ToUpperInvariant();

            if (normalizedCurrency.Length != 3 || !normalizedCurrency.All(char.IsAsciiLetter))
                throw new DomainException("PreferredCurrency must be a 3-letter ISO 4217 code.");

            FirstName = normalizedFirst;
            LastName = normalizedLast;
            PhoneNumber = normalizedPhone;
            DateOfBirth = dateOfBirth;
            PreferredCurrency = normalizedCurrency;
            UpdatedAtUtc = DateTime.UtcNow;
        }
    }
}