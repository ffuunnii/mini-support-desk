package com.example.supportdesk.api;

import com.example.supportdesk.model.TicketPriority;
import com.example.supportdesk.model.TicketStatus;
import jakarta.validation.constraints.*;

import java.time.OffsetDateTime;
import java.util.List;

public class TicketDtos {
  public record TicketDto(String id, String title, TicketStatus status, TicketPriority priority, OffsetDateTime createdAt, String assignee) {}
  public record TicketDetailDto(String id, String title, TicketStatus status, TicketPriority priority, OffsetDateTime createdAt, String assignee, String description) {}
  public record TicketPage(List<TicketDto> items, int page, int pageSize, long total) {}

  public record TicketCreateRequest(
      @NotBlank @Size(min = 3, max = 120) String title,
      @NotBlank @Size(min = 10, max = 5000) String description,
      @NotNull TicketPriority priority
  ) {}

  public record TicketStatusUpdateRequest(@NotNull TicketStatus status) {}
}
