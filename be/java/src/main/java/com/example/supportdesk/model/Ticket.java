package com.example.supportdesk.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tickets")
public class Ticket {
  @Id
  @Column(length = 32)
  private String id;

  @Column(length = 120, nullable = false)
  private String title;

  @Column(length = 5000, nullable = false)
  private String description;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private TicketStatus status;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private TicketPriority priority;

  @Column(name = "created_at", nullable = false)
  private OffsetDateTime createdAt;

  @Column(length = 80)
  private String assignee;

  @Column(nullable = false)
  private Integer version;

  @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("createdAt ASC")
  private List<Comment> comments = new ArrayList<>();

  public Ticket() {}

  // getters/setters
  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public TicketStatus getStatus() { return status; }
  public void setStatus(TicketStatus status) { this.status = status; }
  public TicketPriority getPriority() { return priority; }
  public void setPriority(TicketPriority priority) { this.priority = priority; }
  public OffsetDateTime getCreatedAt() { return createdAt; }
  public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
  public String getAssignee() { return assignee; }
  public void setAssignee(String assignee) { this.assignee = assignee; }
  public Integer getVersion() { return version; }
  public void setVersion(Integer version) { this.version = version; }
  public List<Comment> getComments() { return comments; }
  public void setComments(List<Comment> comments) { this.comments = comments; }
}
