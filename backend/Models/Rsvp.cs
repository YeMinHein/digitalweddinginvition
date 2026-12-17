namespace WeddingApi.Models;

public class Rsvp
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string WeddingId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Attending { get; set; } = "yes";
    public int Guests { get; set; }
    public string Phone { get; set; } = "";
    public string Message { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public Wedding? Wedding { get; set; }
}
