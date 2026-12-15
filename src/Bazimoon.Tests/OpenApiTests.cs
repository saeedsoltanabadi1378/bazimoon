using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;

namespace Bazimoon.Tests;

public class OpenApiTests
{
    [Fact]
    public async Task Development_document_includes_guest_sign_in()
    {
        await using var factory = new BazimoonApiFactory();
        await using var development = factory.WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var client = development.CreateClient();
        var document = await client.GetFromJsonAsync<JsonElement>("/openapi/v1.json");
        Assert.True(document.GetProperty("paths").GetProperty("/api/auth/guest").TryGetProperty("post", out _));
    }
}
