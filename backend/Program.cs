using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WeddingApi.Data;
using WeddingApi.Dtos;
using WeddingApi.Models;

var builder = WebApplication.CreateBuilder(args);

var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://+:{port}");
}

builder.Services.AddOpenApi();

var connectionString =
    builder.Configuration.GetConnectionString("Default")
    ?? Environment.GetEnvironmentVariable("DATABASE_URL")
    ?? "Data Source=wedding.db";
connectionString = NormalizeConnectionString(connectionString);

builder.Services.AddDbContext<WeddingDbContext>(options =>
{
    if (IsPostgres(connectionString))
    {
        options.UseNpgsql(connectionString);
    }
    else
    {
        options.UseSqlite(connectionString);
    }
});

var allowedOrigins = ResolveCorsOrigins(builder.Configuration);

builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("frontend");

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<WeddingDbContext>();
    await db.Database.EnsureCreatedAsync();
    await SeedAsync(db, app.Configuration);
}

static string[] ResolveCorsOrigins(IConfiguration config)
{
    var fromEnv = Environment.GetEnvironmentVariable("CORS_ORIGINS");
    if (!string.IsNullOrWhiteSpace(fromEnv))
    {
        return fromEnv
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(x => x.Length > 0)
            .ToArray();
    }

    return config.GetSection("Cors:Origins").Get<string[]>()
        ?? ["http://localhost:5173", "http://127.0.0.1:5173", "https://yeandtheingiweddininvitation.vercel.app"];
}

static bool IsPostgres(string connectionString)
{
    var value = connectionString.Trim();
    return value.Contains("Host=", StringComparison.OrdinalIgnoreCase)
        || value.Contains("Server=", StringComparison.OrdinalIgnoreCase)
        || value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
        || value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase);
}

static string NormalizeConnectionString(string connectionString)
{
    var value = connectionString.Trim();
    if (!value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
        && !value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
    {
        return value;
    }

    var uri = new Uri(value);
    var userInfo = uri.UserInfo.Split(':', 2);
    var username = Uri.UnescapeDataString(userInfo[0]);
    var password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "";
    var database = uri.AbsolutePath.Trim('/');
    return $"Host={uri.Host};Port={(uri.Port > 0 ? uri.Port : 5432)};Database={database};Username={username};Password={password};SSL Mode=Require;Trust Server Certificate=true";
}

static bool IsAdmin(HttpRequest request, IConfiguration config)
{
    var expected = config["Admin:Passcode"] ?? "";
    if (string.IsNullOrWhiteSpace(expected)) return false;
    if (!request.Headers.TryGetValue("X-Admin-Passcode", out var provided)) return false;
    var a = Encoding.UTF8.GetBytes(expected);
    var b = Encoding.UTF8.GetBytes(provided.ToString());
    return a.Length == b.Length && CryptographicOperations.FixedTimeEquals(a, b);
}

static IResult UnauthorizedAdmin() =>
    Results.Json(new { message = "Admin passcode required." }, statusCode: StatusCodes.Status401Unauthorized);

static WeddingSnapshotDto ToSnapshot(Wedding wedding) =>
    new(
        wedding.Id,
        wedding.ThemeKey,
        new WeddingDetailsDto(
            wedding.GroomEn,
            wedding.BrideEn,
            wedding.GroomMm,
            wedding.BrideMm,
            wedding.ParentsNote,
            wedding.WeddingDate,
            wedding.DisplayDateEn,
            wedding.DisplayDateMm,
            wedding.CeremonyTime,
            wedding.VenueName,
            wedding.VenueAddress,
            wedding.MapUrl,
            wedding.DressCode,
            wedding.HeroImage
        ),
        wedding.Rsvps
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new RsvpDto(x.Id, x.Name, x.Attending, x.Guests, x.Phone, x.Message, x.CreatedAt))
            .ToList(),
        wedding.Photos
            .OrderBy(x => x.Order)
            .Select(x => new PhotoDto(x.Id, x.Url, x.Caption, x.Order, x.CreatedAt))
            .ToList()
    );

static async Task<Wedding> GetOrCreateWedding(WeddingDbContext db, string weddingId)
{
    var wedding = await db.Weddings
        .Include(x => x.Rsvps)
        .Include(x => x.Photos)
        .FirstOrDefaultAsync(x => x.Id == weddingId);

    if (wedding is not null) return wedding;

    wedding = new Wedding { Id = weddingId };
    db.Weddings.Add(wedding);
    await db.SaveChangesAsync();
    return wedding;
}

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/weddings/{weddingId}", async (string weddingId, WeddingDbContext db) =>
{
    var wedding = await GetOrCreateWedding(db, weddingId);
    return Results.Ok(ToSnapshot(wedding));
});

app.MapPut("/api/weddings/{weddingId}/settings", async (
    string weddingId,
    [FromBody] SaveSettingsRequest request,
    HttpRequest http,
    WeddingDbContext db,
    IConfiguration config) =>
{
    if (!IsAdmin(http, config)) return UnauthorizedAdmin();

    var wedding = await GetOrCreateWedding(db, weddingId);
    var details = request.Details;

    wedding.ThemeKey = string.IsNullOrWhiteSpace(request.ThemeKey) ? "gold" : request.ThemeKey.Trim();
    wedding.GroomEn = details.GroomEn?.Trim() ?? "";
    wedding.BrideEn = details.BrideEn?.Trim() ?? "";
    wedding.GroomMm = details.GroomMm?.Trim() ?? "";
    wedding.BrideMm = details.BrideMm?.Trim() ?? "";
    wedding.ParentsNote = details.ParentsNote?.Trim() ?? "";
    wedding.WeddingDate = details.WeddingDate?.Trim() ?? "";
    wedding.DisplayDateEn = details.DisplayDateEn?.Trim() ?? "";
    wedding.DisplayDateMm = details.DisplayDateMm?.Trim() ?? "";
    wedding.CeremonyTime = details.CeremonyTime?.Trim() ?? "";
    wedding.VenueName = details.VenueName?.Trim() ?? "";
    wedding.VenueAddress = details.VenueAddress?.Trim() ?? "";
    wedding.MapUrl = details.MapUrl?.Trim() ?? "";
    wedding.DressCode = details.DressCode?.Trim() ?? "";
    wedding.HeroImage = details.HeroImage?.Trim() ?? "";
    wedding.UpdatedAt = DateTimeOffset.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(ToSnapshot(wedding));
});

app.MapPut("/api/weddings/{weddingId}/photos", async (
    string weddingId,
    [FromBody] SavePhotosRequest request,
    HttpRequest http,
    WeddingDbContext db,
    IConfiguration config) =>
{
    if (!IsAdmin(http, config)) return UnauthorizedAdmin();
    if (request.Photos is null || request.Photos.Count == 0)
    {
        return Results.BadRequest(new { message = "Keep at least one gallery photo." });
    }

    var wedding = await GetOrCreateWedding(db, weddingId);
    db.Photos.RemoveRange(wedding.Photos);

    var next = request.Photos.Select((photo, index) => new Photo
    {
        Id = string.IsNullOrWhiteSpace(photo.Id) || photo.Id.StartsWith("default-", StringComparison.Ordinal) || photo.Id.StartsWith("draft-", StringComparison.Ordinal)
            ? Guid.NewGuid().ToString("N")
            : photo.Id,
        WeddingId = weddingId,
        Url = photo.Url.Trim(),
        Caption = string.IsNullOrWhiteSpace(photo.Caption) ? "Wedding memory" : photo.Caption.Trim(),
        Order = index,
        CreatedAt = DateTimeOffset.UtcNow,
    }).ToList();

    db.Photos.AddRange(next);
    wedding.UpdatedAt = DateTimeOffset.UtcNow;
    await db.SaveChangesAsync();

    wedding.Photos = next;
    return Results.Ok(ToSnapshot(wedding));
});

app.MapDelete("/api/weddings/{weddingId}/photos/{photoId}", async (
    string weddingId,
    string photoId,
    HttpRequest http,
    WeddingDbContext db,
    IConfiguration config) =>
{
    if (!IsAdmin(http, config)) return UnauthorizedAdmin();

    var photo = await db.Photos.FirstOrDefaultAsync(x => x.WeddingId == weddingId && x.Id == photoId);
    if (photo is null) return Results.NotFound();

    db.Photos.Remove(photo);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapPost("/api/weddings/{weddingId}/rsvps", async (
    string weddingId,
    [FromBody] CreateRsvpRequest request,
    WeddingDbContext db) =>
{
    if (!string.Equals(request.Attending, "yes", StringComparison.OrdinalIgnoreCase) &&
        !string.Equals(request.Attending, "no", StringComparison.OrdinalIgnoreCase))
    {
        return Results.BadRequest(new { message = "attending must be yes or no." });
    }

    _ = await GetOrCreateWedding(db, weddingId);

    var rsvp = new Rsvp
    {
        WeddingId = weddingId,
        Name = request.Name.Trim(),
        Attending = request.Attending.Trim().ToLowerInvariant(),
        Guests = request.Attending.Equals("yes", StringComparison.OrdinalIgnoreCase) ? request.Guests : 0,
        Phone = request.Phone?.Trim() ?? "",
        Message = request.Message?.Trim() ?? "",
        CreatedAt = DateTimeOffset.UtcNow,
    };

    db.Rsvps.Add(rsvp);
    await db.SaveChangesAsync();

    return Results.Created(
        $"/api/weddings/{weddingId}/rsvps/{rsvp.Id}",
        new RsvpDto(rsvp.Id, rsvp.Name, rsvp.Attending, rsvp.Guests, rsvp.Phone, rsvp.Message, rsvp.CreatedAt));
});

app.MapDelete("/api/weddings/{weddingId}/rsvps/{rsvpId}", async (
    string weddingId,
    string rsvpId,
    HttpRequest http,
    WeddingDbContext db,
    IConfiguration config) =>
{
    if (!IsAdmin(http, config)) return UnauthorizedAdmin();

    var rsvp = await db.Rsvps.FirstOrDefaultAsync(x => x.WeddingId == weddingId && x.Id == rsvpId);
    if (rsvp is null) return Results.NotFound();

    db.Rsvps.Remove(rsvp);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

static async Task SeedAsync(WeddingDbContext db, IConfiguration config)
{
    var weddingId = config["Wedding:DefaultId"] ?? "ye-theingi-wedding";
    if (await db.Weddings.AnyAsync(x => x.Id == weddingId)) return;

    var wedding = new Wedding { Id = weddingId };
    db.Weddings.Add(wedding);
    await db.SaveChangesAsync();
}
