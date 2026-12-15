using static Bazimoon.Tests.TestIds;
using Microsoft.Extensions.DependencyInjection;
using Bazimoon.Api.Lounge;
using Bazimoon.Infrastructure.History;
using Bazimoon.Infrastructure.Hub;
using Bazimoon.Infrastructure.Identity;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using WebPush;

namespace Bazimoon.Tests;

public class ReminderServiceTests : IClassFixture<BazimoonApiFactory>, IAsyncLifetime
{
    private readonly BazimoonApiFactory _factory;

    public ReminderServiceTests(BazimoonApiFactory factory) => _factory = factory;

    public Task InitializeAsync() => _factory.EnsureDatabaseCreatedAsync();
    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Reminders_GoOutOnceADay_AfterTheirTime_AndSkipPlayersWhoAlreadyPlayed()
    {
        // 09:30 in Tehran is 06:00 UTC.
        var now = new DateTimeOffset(2026, 10, 15, 6, 0, 0, TimeSpan.Zero);
        int today = Progression.PuzzleDay(now);
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BazimoonDbContext>();
        db.PlayerStats.AddRange(
            new PlayerStatsRecord { UserId = U(990001), Username = "due", ReminderTime = "09:00" },
            new PlayerStatsRecord { UserId = U(990002), Username = "later", ReminderTime = "21:00" },
            new PlayerStatsRecord { UserId = U(990003), Username = "solved", ReminderTime = "08:00", LastPuzzleDay = today },
            new PlayerStatsRecord { UserId = U(990004), Username = "off", ReminderTime = "08:00", ReminderEnabled = false });
        db.PlayerStats.Add(new PlayerStatsRecord { UserId = U(990005), Username = "no-device", ReminderTime = "09:00" });
        foreach (var id in new[] { 990001, 990002, 990003, 990004, 990011, 990012 })
            db.PushSubscriptions.Add(new PushSubscriptionRecord { UserId = U(id), Endpoint = $"https://push.example/{id}" });
        var couple = new CoupleRecord { InviterId = U(990011), PartnerId = U(990012), InviteToken = "REMINDTEST", StartDay = today, ReminderTime = "09:15" };
        db.Couples.Add(couple);
        db.CoupleAnswers.Add(new CoupleAnswerRecord { CoupleId = couple.Id, Day = today, UserId = U(990011), Answers = "0,0,0,0,0,0" });
        await db.SaveChangesAsync();

        var notifier = new FakePushNotifier();
        var status = new ReminderStatus();
        await ReminderService.SendDueAsync(db, notifier, now, status: status);
        Assert.Equal(1, status.NoDeviceToday);
        Assert.Equal(0, status.FailedToday);
        Assert.Equal(2, status.SentToday);
        Assert.DoesNotContain(notifier.Sent, m => m.UserId == U(990005));
        Assert.Contains(db.OperationalEvents, e => e.Category == "Reminders" && e.Severity == "Information"
            && e.Message == "Sent 2, no device 1, failed 0");
        var sent = notifier.Sent.Select(m => m.UserId).ToList();
        Assert.Contains(U(990001), sent);
        Assert.Contains(U(990012), sent);
        Assert.DoesNotContain(U(990011), sent);
        Assert.DoesNotContain(U(990002), sent);
        Assert.DoesNotContain(U(990003), sent);
        Assert.DoesNotContain(U(990004), sent);

        var again = new FakePushNotifier();
        await ReminderService.SendDueAsync(db, again, now.AddMinutes(5));
        Assert.DoesNotContain(again.Sent, m => m.UserId == U(990001) || m.UserId == U(990012));
    }

    [Fact]
    public async Task GoneSubscription_IsRemovedAfterDeliveryAttempt()
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BazimoonDbContext>();
        var userId = U(990099);
        var keys = VapidHelper.GenerateVapidKeys();
        db.PushSubscriptions.Add(new PushSubscriptionRecord
        {
            UserId = userId, Endpoint = "https://push.example/expired",
            P256dh = VapidHelper.GenerateVapidKeys().PublicKey,
            Auth = Convert.ToBase64String(new byte[16]).TrimEnd('=')
        });
        await db.SaveChangesAsync();
        using var http = new HttpClient(new GoneHandler());
        var options = Options.Create(new PushOptions { PublicKey = keys.PublicKey, PrivateKey = keys.PrivateKey });
        var notifier = new WebPushNotifier(db, options, http, NullLogger<WebPushNotifier>.Instance);
        Assert.False(await notifier.NotifyAsync(userId, new PushText("Test", "آزمون")));
        Assert.False(db.PushSubscriptions.Any(d => d.UserId == userId));
    }

    private sealed class GoneHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            => Task.FromResult(new HttpResponseMessage(System.Net.HttpStatusCode.Gone));
    }

    [Fact]
    public void TehranClock_IsThreeAndAHalfHoursAhead() =>
        Assert.Equal("03:30", ReminderService.TehranClock(new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero)));
}
