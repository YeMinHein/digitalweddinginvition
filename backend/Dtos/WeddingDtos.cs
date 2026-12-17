using System.ComponentModel.DataAnnotations;

namespace WeddingApi.Dtos;

public record WeddingDetailsDto(
    string GroomEn,
    string BrideEn,
    string GroomMm,
    string BrideMm,
    string ParentsNote,
    string WeddingDate,
    string DisplayDateEn,
    string DisplayDateMm,
    string CeremonyTime,
    string VenueName,
    string VenueAddress,
    string MapUrl,
    string DressCode,
    string HeroImage
);

public record RsvpDto(
    string Id,
    string Name,
    string Attending,
    int Guests,
    string Phone,
    string Message,
    DateTimeOffset CreatedAt
);

public record PhotoDto(
    string Id,
    string Url,
    string Caption,
    int Order,
    DateTimeOffset CreatedAt
);

public record WeddingSnapshotDto(
    string Id,
    string ThemeKey,
    WeddingDetailsDto Details,
    IReadOnlyList<RsvpDto> Rsvps,
    IReadOnlyList<PhotoDto> Photos
);

public class SaveSettingsRequest
{
    [Required]
    public string ThemeKey { get; set; } = "gold";

    [Required]
    public WeddingDetailsDto Details { get; set; } = new(
        "", "", "", "", "", "", "", "", "", "", "", "", "", "");
}

public class CreateRsvpRequest
{
    [Required, MinLength(1), MaxLength(100)]
    public string Name { get; set; } = "";

    [Required, RegularExpression("^(yes|no)$")]
    public string Attending { get; set; } = "yes";

    [Range(0, 5)]
    public int Guests { get; set; }

    [MaxLength(30)]
    public string Phone { get; set; } = "";

    [MaxLength(500)]
    public string Message { get; set; } = "";
}

public class PhotoInputDto
{
    public string? Id { get; set; }

    [Required, MaxLength(2000)]
    public string Url { get; set; } = "";

    [MaxLength(200)]
    public string Caption { get; set; } = "Wedding memory";
}

public class SavePhotosRequest
{
    [Required, MinLength(1)]
    public List<PhotoInputDto> Photos { get; set; } = [];
}
