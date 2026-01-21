package com.example.supportdesk.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public class CommentDtos {
  public record CommentDto(String id, String ticketId, String author, String message, OffsetDateTime createdAt) {}

  public record CommentCreateRequest(
      @NotBlank @Size(min = 2, max = 60) String author,
      @NotBlank @Size(min = 2, max = 2000) String message
  ) {}
}
