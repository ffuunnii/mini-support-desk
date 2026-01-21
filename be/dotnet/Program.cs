using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDb>(opt =>
{
    var cs = builder.Configuration.GetConnectionString("Default");
    if (string.IsNullOrWhiteSpace(cs))
        throw new InvalidOperationException("Missing ConnectionStrings:Default");
    opt.UseNpgsql(cs);
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Mini Support Desk API (.NET)", Version = "1.0.0" });
    c.AddSecurityDefinition("bearerAuth", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Use token: dev-token"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { new OpenApiSecurityScheme{ Reference = new OpenApiReference{ Type = ReferenceType.SecurityScheme, Id="bearerAuth"}}, Array.Empty<string>() }
    });
});

builder.Services.AddCors(opt =>
{
    opt.AddDefaultPolicy(p => p
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowAnyOrigin()
        .WithExposedHeaders("ETag"));
});

var app = builder.Build();
app.UseCors();

var expectedToken = builder.Configuration["AUTH_BEARER_TOKEN"] ?? "dev-token";
app.Use(async (ctx, next) =>
{
    // Public endpoints: swagger + health
    var path = ctx.Request.Path.Value ?? "";
    if (path.StartsWith("/swagger") || path.StartsWith("/health"))
    {
        await next();
        return;
    }

    var auth = ctx.Request.Headers.Authorization.ToString();
    if (!auth.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) || auth["Bearer ".Length..].Trim() != expectedToken)
    {
        ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
        await ctx.Response.WriteAsJsonAsync(new ApiError("UNAUTHORIZED", "Missing or invalid bearer token"));
        return;
    }
    await next();
});

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

if (app.Environment.IsDevelopment() || true)
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Ensure DB exists + seed
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    await db.Database.EnsureCreatedAsync();
    await SeedData.EnsureSeededAsync(db);
}

app.MapGet("/tickets", async (
    AppDb db,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 10,
    [FromQuery] TicketStatus? status = null,
    [FromQuery] TicketPriority? priority = null,
    [FromQuery] string? q = null,
    [FromQuery] string? sort = null
) =>
{
    page = Math.Max(1, page);
    pageSize = Math.Clamp(pageSize, 1, 50);

    IQueryable<Ticket> query = db.Tickets.AsNoTracking();

    if (status is not null) query = query.Where(t => t.Status == status);
    if (priority is not null) query = query.Where(t => t.Priority == priority);
    if (!string.IsNullOrWhiteSpace(q)) query = query.Where(t => EF.Functions.ILike(t.Title, $"%{q.Trim()}%"));

    query = ApplySort(query, sort);

    var total = await query.CountAsync();
    var items = await query
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(t => new TicketDto(t.Id, t.Title, t.Status, t.Priority, t.CreatedAt, t.Assignee))
        .ToListAsync();

    return Results.Ok(new TicketPage(items, page, pageSize, total));
});

app.MapPost("/tickets", async (AppDb db, [FromBody] TicketCreateRequest req) =>
{
    var errors = ValidateTicketCreate(req);
    if (errors.Count > 0)
        return Results.BadRequest(new ApiError("VALIDATION_ERROR", "Invalid request", errors));

    var ticket = new Ticket
    {
        Id = $"TCK-{Random.Shared.Next(1000, 9999)}",
        Title = req.Title.Trim(),
        Description = req.Description.Trim(),
        Priority = req.Priority,
        Status = TicketStatus.OPEN,
        CreatedAt = DateTimeOffset.UtcNow,
        Assignee = null,
        Version = 1
    };

    db.Tickets.Add(ticket);
    await db.SaveChangesAsync();

    return Results.Created($"/tickets/{ticket.Id}", new TicketDto(ticket.Id, ticket.Title, ticket.Status, ticket.Priority, ticket.CreatedAt, ticket.Assignee));
});

app.MapGet("/tickets/{ticketId}", async (HttpContext ctx, AppDb db, string ticketId) =>
{
    var t = await db.Tickets.AsNoTracking().FirstOrDefaultAsync(x => x.Id == ticketId);
    if (t is null) return Results.NotFound(new ApiError("NOT_FOUND", "Ticket not found"));

    ctx.Response.Headers.ETag = $"\"v{t.Version}\"";

    var detail = new TicketDetailDto(t.Id, t.Title, t.Status, t.Priority, t.CreatedAt, t.Assignee, t.Description);
    return Results.Ok(detail);
});

app.MapGet("/tickets/{ticketId}/comments", async (AppDb db, string ticketId) =>
{
    var exists = await db.Tickets.AsNoTracking().AnyAsync(t => t.Id == ticketId);
    if (!exists) return Results.NotFound(new ApiError("NOT_FOUND", "Ticket not found"));

    var items = await db.Comments.AsNoTracking()
        .Where(c => c.TicketId == ticketId)
        .OrderBy(c => c.CreatedAt)
        .Select(c => new CommentDto(c.Id, c.TicketId, c.Author, c.Message, c.CreatedAt))
        .ToListAsync();

    return Results.Ok(items);
});

app.MapPost("/tickets/{ticketId}/comments", async (AppDb db, string ticketId, [FromBody] CommentCreateRequest req) =>
{
    var ticket = await db.Tickets.FirstOrDefaultAsync(t => t.Id == ticketId);
    if (ticket is null) return Results.NotFound(new ApiError("NOT_FOUND", "Ticket not found"));

    var errors = ValidateCommentCreate(req);
    if (errors.Count > 0)
        return Results.BadRequest(new ApiError("VALIDATION_ERROR", "Invalid request", errors));

    var comment = new Comment
    {
        Id = $"CMT-{Random.Shared.Next(10000, 99999)}",
        TicketId = ticketId,
        Author = req.Author.Trim(),
        Message = req.Message.Trim(),
        CreatedAt = DateTimeOffset.UtcNow
    };

    db.Comments.Add(comment);
    await db.SaveChangesAsync();

    return Results.Created($"/tickets/{ticketId}/comments", new CommentDto(comment.Id, comment.TicketId, comment.Author, comment.Message, comment.CreatedAt));
});

app.MapPatch("/tickets/{ticketId}/status", async (HttpContext ctx, AppDb db, string ticketId, [FromBody] TicketStatusUpdateRequest req) =>
{
    var ticket = await db.Tickets.FirstOrDefaultAsync(t => t.Id == ticketId);
    if (ticket is null) return Results.NotFound(new ApiError("NOT_FOUND", "Ticket not found"));

    var ifMatch = ctx.Request.Headers.IfMatch.ToString();
    var currentEtag = $"\"v{ticket.Version}\"";
    if (string.IsNullOrWhiteSpace(ifMatch))
        return Results.BadRequest(new ApiError("VALIDATION_ERROR", "Missing If-Match header"));
    if (ifMatch.Trim() != currentEtag)
        return Results.Json(new ApiError("PRECONDITION_FAILED", "ETag does not match current ticket version"),
    statusCode: StatusCodes.Status412PreconditionFailed
);

    ticket.Status = req.Status;
    ticket.Version += 1;
    await db.SaveChangesAsync();

    ctx.Response.Headers.ETag = $"\"v{ticket.Version}\"";
    return Results.Ok(new TicketDto(ticket.Id, ticket.Title, ticket.Status, ticket.Priority, ticket.CreatedAt, ticket.Assignee));
});

app.Run();

static IQueryable<Ticket> ApplySort(IQueryable<Ticket> q, string? sort)
{
    // sort example: createdAt:desc OR priority:asc
    if (string.IsNullOrWhiteSpace(sort))
        return q.OrderByDescending(t => t.CreatedAt);

    var parts = sort.Split(':', 2, StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
    var field = parts.ElementAtOrDefault(0)?.ToLowerInvariant();
    var dir = parts.ElementAtOrDefault(1)?.ToLowerInvariant() ?? "asc";
    var desc = dir == "desc";

    return field switch
    {
        "createdat" => desc ? q.OrderByDescending(t => t.CreatedAt) : q.OrderBy(t => t.CreatedAt),
        "priority" => desc ? q.OrderByDescending(t => t.Priority) : q.OrderBy(t => t.Priority),
        _ => q.OrderByDescending(t => t.CreatedAt)
    };
}

static Dictionary<string, object> AddFieldError(Dictionary<string, object> errors, string field, string message)
{
    errors[field] = message;
    return errors;
}

static Dictionary<string, object> ValidateTicketCreate(TicketCreateRequest req)
{
    var errors = new Dictionary<string, object>();
    if (string.IsNullOrWhiteSpace(req.Title) || req.Title.Trim().Length < 3 || req.Title.Trim().Length > 120)
        AddFieldError(errors, "title", "Title must be 3-120 characters");
    if (string.IsNullOrWhiteSpace(req.Description) || req.Description.Trim().Length < 10 || req.Description.Trim().Length > 5000)
        AddFieldError(errors, "description", "Description must be 10-5000 characters");
    return errors;
}

static Dictionary<string, object> ValidateCommentCreate(CommentCreateRequest req)
{
    var errors = new Dictionary<string, object>();
    if (string.IsNullOrWhiteSpace(req.Author) || req.Author.Trim().Length < 2 || req.Author.Trim().Length > 60)
        AddFieldError(errors, "author", "Author must be 2-60 characters");
    if (string.IsNullOrWhiteSpace(req.Message) || req.Message.Trim().Length < 2 || req.Message.Trim().Length > 2000)
        AddFieldError(errors, "message", "Message must be 2-2000 characters");
    return errors;
}

record TicketDto(string Id, string Title, TicketStatus Status, TicketPriority Priority, DateTimeOffset CreatedAt, string? Assignee);
record TicketDetailDto(string Id, string Title, TicketStatus Status, TicketPriority Priority, DateTimeOffset CreatedAt, string? Assignee, string Description);
record TicketPage(List<TicketDto> Items, int Page, int PageSize, int Total);

record TicketCreateRequest(string Title, string Description, TicketPriority Priority);
record TicketStatusUpdateRequest(TicketStatus Status);

record CommentDto(string Id, string TicketId, string Author, string Message, DateTimeOffset CreatedAt);
record CommentCreateRequest(string Author, string Message);

record ApiError(string Code, string Message, object? Details = null);

enum TicketStatus { OPEN, IN_PROGRESS, RESOLVED, CLOSED }
enum TicketPriority { LOW, MEDIUM, HIGH }

class Ticket
{
    public string Id { get; set; } = default!;
    public string Title { get; set; } = default!;
    public string Description { get; set; } = default!;
    public TicketStatus Status { get; set; }
    public TicketPriority Priority { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public string? Assignee { get; set; }
    public int Version { get; set; }
    public List<Comment> Comments { get; set; } = new();
}

class Comment
{
    public string Id { get; set; } = default!;
    public string TicketId { get; set; } = default!;
    public Ticket Ticket { get; set; } = default!;
    public string Author { get; set; } = default!;
    public string Message { get; set; } = default!;
    public DateTimeOffset CreatedAt { get; set; }
}

class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> options) : base(options) { }
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<Comment> Comments => Set<Comment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Ticket>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasMaxLength(32);
            e.Property(x => x.Title).HasMaxLength(120).IsRequired();
            e.Property(x => x.Description).HasMaxLength(5000).IsRequired();
            e.Property(x => x.Assignee).HasMaxLength(80);
            e.Property(x => x.Version).IsConcurrencyToken();
        });

        modelBuilder.Entity<Comment>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).HasMaxLength(32);
            e.Property(x => x.Author).HasMaxLength(60).IsRequired();
            e.Property(x => x.Message).HasMaxLength(2000).IsRequired();
            e.HasOne(x => x.Ticket).WithMany(t => t.Comments).HasForeignKey(x => x.TicketId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}

static class SeedData
{
    public static async Task EnsureSeededAsync(AppDb db)
    {
        if (await db.Tickets.AnyAsync()) return;

        var priorities = new[] { TicketPriority.LOW, TicketPriority.MEDIUM, TicketPriority.HIGH };
        var statuses = new[] { TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, TicketStatus.CLOSED };
        var assignees = new[] { null, "Alice", "Bob", "Charlie", "Dana" };

        var tickets = new List<Ticket>();
        for (int i = 0; i < 60; i++)
        {
            var t = new Ticket
            {
                Id = $"TCK-{1000 + i}",
                Title = i % 7 == 0 ? $"[Safari] Can’t submit form #{i}" : $"Ticket #{i}: Example issue",
                Description = "Repro steps:\n1) Do a thing\n2) Observe a bug\n\nExpected: Works.\nActual: Broken.",
                Priority = priorities[i % priorities.Length],
                Status = statuses[i % statuses.Length],
                CreatedAt = DateTimeOffset.UtcNow.AddDays(-i),
                Assignee = assignees[i % assignees.Length],
                Version = 1
            };
            tickets.Add(t);
        }

        db.Tickets.AddRange(tickets);

        // Add comments for some tickets
        var comments = new List<Comment>();
        foreach (var t in tickets.Where((_, idx) => idx % 3 == 0))
        {
            comments.Add(new Comment
            {
                Id = $"CMT-{t.Id}-1",
                TicketId = t.Id,
                Author = "System",
                Message = "Initial report created.",
                CreatedAt = t.CreatedAt.AddHours(1)
            });

            if (t.Priority == TicketPriority.HIGH)
            {
                comments.Add(new Comment
                {
                    Id = $"CMT-{t.Id}-2",
                    TicketId = t.Id,
                    Author = "Alice",
                    Message = "Looking into this.",
                    CreatedAt = t.CreatedAt.AddHours(5)
                });
            }
        }

        db.Comments.AddRange(comments);
        await db.SaveChangesAsync();
    }
}
