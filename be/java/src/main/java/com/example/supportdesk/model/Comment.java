package com.example.supportdesk.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "comments")
public class Comment {
  @Id
  @Column(length = 32)
  private String id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "ticket_id")
  private Ticket ticket;

  @Column(name = "ticket_id", insertable = false, updatable = false)
  private String ticketId;

  @Column(length = 60, nullable = false)
  private String author;

  @Column(length = 2000, nullable = false)
  private String message;

  @Column(name = "created_at", nullable = false)
  private OffsetDateTime createdAt;

  public Comment() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public Ticket getTicket() { return ticket; }
  public void setTicket(Ticket ticket) { this.ticket = ticket; }
  public String getTicketId() { return ticketId; }
  public String getAuthor() { return author; }
  public void setAuthor(String author) { this.author = author; }
  public String getMessage() { return message; }
  public void setMessage(String message) { this.message = message; }
  public OffsetDateTime getCreatedAt() { return createdAt; }
  public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
