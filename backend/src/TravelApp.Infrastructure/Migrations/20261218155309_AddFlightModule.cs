using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TravelApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddFlightModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Airlines",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    IataCode = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    IcaoCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: true),
                    LogoUrl = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Airlines", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Countries",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    IsoCode = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Countries", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "FlightBookingDetails",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BookingId = table.Column<Guid>(type: "uuid", nullable: false),
                    TripType = table.Column<int>(type: "integer", nullable: false),
                    CabinClass = table.Column<int>(type: "integer", nullable: false),
                    ProviderCode = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    OfferId = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    DemoTicketReference = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    OriginAirportCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    OriginCityName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    DestinationAirportCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    DestinationCityName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    DepartureAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ReturnDepartureAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    PrimaryAirlineCode = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    PrimaryAirlineName = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    PassengerCount = table.Column<int>(type: "integer", nullable: false),
                    OutboundStops = table.Column<int>(type: "integer", nullable: false),
                    FareType = table.Column<int>(type: "integer", nullable: false),
                    FareFamilyName = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    FareIsRefundable = table.Column<bool>(type: "boolean", nullable: false),
                    FreeCancellationHoursBeforeDeparture = table.Column<int>(type: "integer", nullable: true),
                    RefundPenaltyPercentage = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    FareIsChangeable = table.Column<bool>(type: "boolean", nullable: false),
                    SeatSelectionIncluded = table.Column<bool>(type: "boolean", nullable: false),
                    BaseFareAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    BaseFareCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    TaxesAndFeesAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    TaxesAndFeesCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    TotalPriceAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    TotalPriceCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FlightBookingDetails", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FlightBookingDetails_Bookings_BookingId",
                        column: x => x.BookingId,
                        principalTable: "Bookings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Cities",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CountryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    IataCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Cities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Cities_Countries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "Countries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "BookedBaggageAllowances",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Type = table.Column<int>(type: "integer", nullable: false),
                    Quantity = table.Column<int>(type: "integer", nullable: false),
                    MaxWeightKg = table.Column<int>(type: "integer", nullable: true),
                    Description = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    FlightBookingDetailId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookedBaggageAllowances", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BookedBaggageAllowances_FlightBookingDetails_FlightBookingD~",
                        column: x => x.FlightBookingDetailId,
                        principalTable: "FlightBookingDetails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BookedItineraries",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ItineraryOrder = table.Column<int>(type: "integer", nullable: false),
                    Direction = table.Column<int>(type: "integer", nullable: false),
                    TotalDurationMinutes = table.Column<int>(type: "integer", nullable: false),
                    StopsCount = table.Column<int>(type: "integer", nullable: false),
                    FlightBookingDetailId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookedItineraries", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BookedItineraries_FlightBookingDetails_FlightBookingDetailId",
                        column: x => x.FlightBookingDetailId,
                        principalTable: "FlightBookingDetails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BookedPassengerFares",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PassengerType = table.Column<int>(type: "integer", nullable: false),
                    Count = table.Column<int>(type: "integer", nullable: false),
                    UnitBaseFareAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    UnitBaseFareCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    UnitTaxesAndFeesAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    UnitTaxesAndFeesCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    UnitTotalAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    UnitTotalCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    LineTotalAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    LineTotalCurrency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    FlightBookingDetailId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookedPassengerFares", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BookedPassengerFares_FlightBookingDetails_FlightBookingDeta~",
                        column: x => x.FlightBookingDetailId,
                        principalTable: "FlightBookingDetails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BookingPassengers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FlightBookingDetailId = table.Column<Guid>(type: "uuid", nullable: false),
                    PassengerType = table.Column<int>(type: "integer", nullable: false),
                    FirstName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    LastName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    DateOfBirth = table.Column<DateOnly>(type: "date", nullable: false),
                    Email = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    IsPrimaryPassenger = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookingPassengers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BookingPassengers_FlightBookingDetails_FlightBookingDetailId",
                        column: x => x.FlightBookingDetailId,
                        principalTable: "FlightBookingDetails",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Airports",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CityId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    IataCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    IcaoCode = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: true),
                    TimeZoneId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    Latitude = table.Column<double>(type: "double precision", nullable: false),
                    Longitude = table.Column<double>(type: "double precision", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Airports", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Airports_Cities_CityId",
                        column: x => x.CityId,
                        principalTable: "Cities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "BookedSegments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    SegmentOrder = table.Column<int>(type: "integer", nullable: false),
                    MarketingAirlineCode = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    MarketingAirlineName = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    OperatingAirlineCode = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: true),
                    OperatingAirlineName = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: true),
                    FlightNumber = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    OriginAirportCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    OriginAirportName = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    OriginCityName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    DestinationAirportCode = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    DestinationAirportName = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    DestinationCityName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    DepartureAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ArrivalAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    DurationMinutes = table.Column<int>(type: "integer", nullable: false),
                    CabinClass = table.Column<int>(type: "integer", nullable: false),
                    AircraftType = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: true),
                    BookedItineraryId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookedSegments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BookedSegments_BookedItineraries_BookedItineraryId",
                        column: x => x.BookedItineraryId,
                        principalTable: "BookedItineraries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Airlines_IataCode",
                table: "Airlines",
                column: "IataCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Airlines_IcaoCode",
                table: "Airlines",
                column: "IcaoCode",
                unique: true,
                filter: "\"IcaoCode\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Airports_CityId_IsActive",
                table: "Airports",
                columns: new[] { "CityId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_Airports_IataCode",
                table: "Airports",
                column: "IataCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Airports_IcaoCode",
                table: "Airports",
                column: "IcaoCode",
                unique: true,
                filter: "\"IcaoCode\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_BookedBaggageAllowances_FlightBookingDetailId_Type",
                table: "BookedBaggageAllowances",
                columns: new[] { "FlightBookingDetailId", "Type" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookedItineraries_FlightBookingDetailId_ItineraryOrder",
                table: "BookedItineraries",
                columns: new[] { "FlightBookingDetailId", "ItineraryOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookedPassengerFares_FlightBookingDetailId_PassengerType",
                table: "BookedPassengerFares",
                columns: new[] { "FlightBookingDetailId", "PassengerType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookedSegments_BookedItineraryId_SegmentOrder",
                table: "BookedSegments",
                columns: new[] { "BookedItineraryId", "SegmentOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BookingPassengers_FlightBookingDetailId",
                table: "BookingPassengers",
                column: "FlightBookingDetailId");

            migrationBuilder.CreateIndex(
                name: "IX_Cities_CountryId_Name",
                table: "Cities",
                columns: new[] { "CountryId", "Name" });

            migrationBuilder.CreateIndex(
                name: "IX_Cities_IataCode",
                table: "Cities",
                column: "IataCode");

            migrationBuilder.CreateIndex(
                name: "IX_Countries_IsoCode",
                table: "Countries",
                column: "IsoCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Countries_Name",
                table: "Countries",
                column: "Name");

            migrationBuilder.CreateIndex(
                name: "IX_FlightBookingDetails_BookingId",
                table: "FlightBookingDetails",
                column: "BookingId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FlightBookingDetails_DepartureAtUtc",
                table: "FlightBookingDetails",
                column: "DepartureAtUtc");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Airlines");

            migrationBuilder.DropTable(
                name: "Airports");

            migrationBuilder.DropTable(
                name: "BookedBaggageAllowances");

            migrationBuilder.DropTable(
                name: "BookedPassengerFares");

            migrationBuilder.DropTable(
                name: "BookedSegments");

            migrationBuilder.DropTable(
                name: "BookingPassengers");

            migrationBuilder.DropTable(
                name: "Cities");

            migrationBuilder.DropTable(
                name: "BookedItineraries");

            migrationBuilder.DropTable(
                name: "Countries");

            migrationBuilder.DropTable(
                name: "FlightBookingDetails");
        }
    }
}
