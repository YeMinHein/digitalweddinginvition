namespace WeddingApi.Models;

public class Photo
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string WeddingId { get; set; } = "";
    public string Url { get; set; } = "";
    public string Caption { get; set; } = "Wedding memory";
    public int Order { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public Wedding? Wedding { get; set; }
}
