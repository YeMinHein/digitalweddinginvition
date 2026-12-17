using Microsoft.EntityFrameworkCore;
using WeddingApi.Models;

namespace WeddingApi.Data;

public class WeddingDbContext(DbContextOptions<WeddingDbContext> options) : DbContext(options)
{
    public DbSet<Wedding> Weddings => Set<Wedding>();
    public DbSet<Rsvp> Rsvps => Set<Rsvp>();
    public DbSet<Photo> Photos => Set<Photo>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Wedding>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Id).HasMaxLength(80);
        });

        modelBuilder.Entity<Rsvp>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Id).HasMaxLength(40);
            entity.Property(x => x.WeddingId).HasMaxLength(80);
            entity.Property(x => x.Name).HasMaxLength(100);
            entity.Property(x => x.Attending).HasMaxLength(8);
            entity.Property(x => x.Phone).HasMaxLength(30);
            entity.Property(x => x.Message).HasMaxLength(500);
            entity.HasOne(x => x.Wedding)
                .WithMany(x => x.Rsvps)
                .HasForeignKey(x => x.WeddingId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(x => x.WeddingId);
        });

        modelBuilder.Entity<Photo>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Id).HasMaxLength(40);
            entity.Property(x => x.WeddingId).HasMaxLength(80);
            entity.Property(x => x.Url).HasMaxLength(2000);
            entity.Property(x => x.Caption).HasMaxLength(200);
            entity.HasOne(x => x.Wedding)
                .WithMany(x => x.Photos)
                .HasForeignKey(x => x.WeddingId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(x => x.WeddingId);
        });
    }
}
