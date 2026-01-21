package com.example.supportdesk.api;

import com.example.supportdesk.model.*;
import com.example.supportdesk.repo.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.*;

import static com.example.supportdesk.api.TicketDtos.*;
import static com.example.supportdesk.api.CommentDtos.*;

@RestController
public class TicketController {

  private final TicketRepository tickets;
  private final CommentRepository comments;

  public TicketController(TicketRepository tickets, CommentRepository comments) {
    this.tickets = tickets;
    this.comments = comments;
  }

  @GetMapping("/health")
  public Map<String, String> health() {
    return Map.of("status", "ok");
  }

  @GetMapping("/tickets")
  public TicketPage listTickets(
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "10") int pageSize,
      @RequestParam(required = false) TicketStatus status,
      @RequestParam(required = false) TicketPriority priority,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) String sort
  ) {
    page = Math.max(1, page);
    pageSize = Math.min(50, Math.max(1, pageSize));

    Specification<Ticket> spec = Specification.where(null);
    if (status != null) spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
    if (priority != null) spec = spec.and((root, query, cb) -> cb.equal(root.get("priority"), priority));
    if (q != null && !q.isBlank()) {
      var like = "%" + q.trim().toLowerCase() + "%";
      spec = spec.and((root, query, cb) -> cb.like(cb.lower(root.get("title")), like));
    }

    Sort s = parseSort(sort);
    var pageable = PageRequest.of(page - 1, pageSize, s);

    var result = tickets.findAll(spec, pageable);

    var items = result.getContent().stream()
        .map(t -> new TicketDto(t.getId(), t.getTitle(), t.getStatus(), t.getPriority(), t.getCreatedAt(), t.getAssignee()))
        .toList();

    return new TicketPage(items, page, pageSize, result.getTotalElements());
  }

  @PostMapping("/tickets")
  public ResponseEntity<TicketDto> createTicket(@Valid @RequestBody TicketCreateRequest req) {
    var t = new Ticket();
    t.setId("TCK-" + (1000 + new Random().nextInt(9000)));
    t.setTitle(req.title().trim());
    t.setDescription(req.description().trim());
    t.setPriority(req.priority());
    t.setStatus(TicketStatus.OPEN);
    t.setCreatedAt(OffsetDateTime.now().withNano(0));
    t.setAssignee(null);
    t.setVersion(1);

    tickets.save(t);

    var dto = new TicketDto(t.getId(), t.getTitle(), t.getStatus(), t.getPriority(), t.getCreatedAt(), t.getAssignee());
    return ResponseEntity.status(201).body(dto);
  }

  @GetMapping("/tickets/{ticketId}")
  public ResponseEntity<?> getTicket(@PathVariable String ticketId) {
    var t = tickets.findById(ticketId).orElse(null);
    if (t == null) return ResponseEntity.status(404).body(ApiError.simple("NOT_FOUND", "Ticket not found"));

	    // ETag values are typically quoted per HTTP conventions (e.g. "v3")
	    var etag = "\"v" + t.getVersion() + "\"";
    var dto = new TicketDetailDto(t.getId(), t.getTitle(), t.getStatus(), t.getPriority(), t.getCreatedAt(), t.getAssignee(), t.getDescription());
    return ResponseEntity.ok().eTag(etag).body(dto);
  }

  @PatchMapping("/tickets/{ticketId}/status")
  public ResponseEntity<?> updateStatus(
      @PathVariable String ticketId,
      @RequestHeader(value = HttpHeaders.IF_MATCH, required = false) String ifMatch,
      @Valid @RequestBody TicketStatusUpdateRequest req
  ) {
    var t = tickets.findById(ticketId).orElse(null);
    if (t == null) return ResponseEntity.status(404).body(ApiError.simple("NOT_FOUND", "Ticket not found"));

	    var currentEtag = "\"v" + t.getVersion() + "\"";
    if (ifMatch == null || ifMatch.isBlank()) {
      return ResponseEntity.badRequest().body(ApiError.simple("VALIDATION_ERROR", "Missing If-Match header"));
    }
    if (!ifMatch.trim().equals(currentEtag)) {
      return ResponseEntity.status(412).body(ApiError.simple("PRECONDITION_FAILED", "ETag does not match current ticket version"));
    }

    t.setStatus(req.status());
    t.setVersion(t.getVersion() + 1);
    tickets.save(t);

	    var newEtag = "\"v" + t.getVersion() + "\"";
    var dto = new TicketDto(t.getId(), t.getTitle(), t.getStatus(), t.getPriority(), t.getCreatedAt(), t.getAssignee());
    return ResponseEntity.ok().eTag(newEtag).body(dto);
  }

  @GetMapping("/tickets/{ticketId}/comments")
  public ResponseEntity<?> listComments(@PathVariable String ticketId) {
    if (!tickets.existsById(ticketId)) {
      return ResponseEntity.status(404).body(ApiError.simple("NOT_FOUND", "Ticket not found"));
    }
    var items = comments.findByTicketIdOrderByCreatedAtAsc(ticketId).stream()
        .map(c -> new CommentDto(c.getId(), c.getTicketId(), c.getAuthor(), c.getMessage(), c.getCreatedAt()))
        .toList();
    return ResponseEntity.ok(items);
  }

  @PostMapping("/tickets/{ticketId}/comments")
  public ResponseEntity<?> addComment(@PathVariable String ticketId, @Valid @RequestBody CommentCreateRequest req) {
    var t = tickets.findById(ticketId).orElse(null);
    if (t == null) return ResponseEntity.status(404).body(ApiError.simple("NOT_FOUND", "Ticket not found"));

    var c = new Comment();
    c.setId("CMT-" + (10000 + new Random().nextInt(90000)));
    c.setTicket(t);
    c.setAuthor(req.author().trim());
    c.setMessage(req.message().trim());
    c.setCreatedAt(OffsetDateTime.now().withNano(0));

    comments.save(c);

    var dto = new CommentDto(c.getId(), ticketId, c.getAuthor(), c.getMessage(), c.getCreatedAt());
    return ResponseEntity.status(201).body(dto);
  }

  private static Sort parseSort(String sort) {
    if (sort == null || sort.isBlank()) return Sort.by(Sort.Direction.DESC, "createdAt");

    var parts = sort.split(":", 2);
    var field = parts[0].trim().toLowerCase();
    var dir = parts.length > 1 ? parts[1].trim().toLowerCase() : "asc";
    var desc = dir.equals("desc");

    return switch (field) {
      case "createdat" -> Sort.by(desc ? Sort.Direction.DESC : Sort.Direction.ASC, "createdAt");
      case "priority" -> Sort.by(desc ? Sort.Direction.DESC : Sort.Direction.ASC, "priority");
      default -> Sort.by(Sort.Direction.DESC, "createdAt");
    };
  }
}
