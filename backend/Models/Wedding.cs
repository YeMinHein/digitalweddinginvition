namespace WeddingApi.Models;

public class Wedding
{
    public string Id { get; set; } = "ye-theingi-wedding";
    public string ThemeKey { get; set; } = "gold";
    public string GroomEn { get; set; } = "Ye Min Hein";
    public string BrideEn { get; set; } = "Theingi Tun";
    public string GroomMm { get; set; } = "မောင်ရဲမင်းဟိန်း";
    public string BrideMm { get; set; } = "မသိင်္ဂီထွန်း";
    public string ParentsNote { get; set; } = "နှစ်ဖက်သော မိဘများ၏ သဘောတူခွင့်ပြုချက်ဖြင့်";
    public string WeddingDate { get; set; } = "2027-02-14T09:00";
    public string DisplayDateEn { get; set; } = "Sunday, February 14, 2027";
    public string DisplayDateMm { get; set; } = "၁၃၈၈ ခုနှစ်၊ တပို့တွဲလဆန်း (၈) ရက်၊ တနင်္ဂနွေနေ့";
    public string CeremonyTime { get; set; } = "09:00 AM – 11:30 AM";
    public string VenueName { get; set; } = "Lotte Hotel Yangon (Crystal Ballroom)";
    public string VenueAddress { get; set; } = "No. 82, Sin Phyu Shin Avenue, Pyay Road, Yangon";
    public string MapUrl { get; set; } = "https://maps.google.com/?q=Lotte+Hotel+Yangon";
    public string DressCode { get; set; } = "";
    public string HeroImage { get; set; } =
        "https://drive.google.com/file/d/14hYrr3CmLsg-6gypBJM0D5Vbrv-ebrv5/view?usp=sharing";
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<Rsvp> Rsvps { get; set; } = [];
    public List<Photo> Photos { get; set; } = [];
}
