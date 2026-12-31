# Stage 1: Restore & Build
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copy csproj files first for better Docker layer caching
COPY ["src/TravelApp.Domain/TravelApp.Domain.csproj", "src/TravelApp.Domain/"]
COPY ["src/TravelApp.Application/TravelApp.Application.csproj", "src/TravelApp.Application/"]
COPY ["src/TravelApp.Infrastructure/TravelApp.Infrastructure.csproj", "src/TravelApp.Infrastructure/"]
COPY ["src/TravelApp.Api/TravelApp.Api.csproj", "src/TravelApp.Api/"]

RUN dotnet restore "src/TravelApp.Api/TravelApp.Api.csproj"

# Copy remaining source code and publish Release build
COPY src/ src/
RUN dotnet publish "src/TravelApp.Api/TravelApp.Api.csproj" -c Release -o /app/publish --no-restore /p:UseAppHost=false

# Stage 2: Minimal ASP.NET Core Runtime
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
ENV DOTNET_RUNNING_IN_CONTAINER=true

EXPOSE 8080

COPY --from=build /app/publish .

# Run as built-in non-root app user (.NET 8/9 base images provide APP_UID)
USER $APP_UID

ENTRYPOINT ["dotnet", "TravelApp.Api.dll"]
