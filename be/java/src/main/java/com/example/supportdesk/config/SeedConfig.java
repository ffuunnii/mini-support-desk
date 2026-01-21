package com.example.supportdesk.config;

import com.example.supportdesk.model.*;
import com.example.supportdesk.repo.CommentRepository;
import com.example.supportdesk.repo.TicketRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.OffsetDateTime;
import java.util.*;

@Configuration
public class SeedConfig {

  @Bean
  CommandLineRunner seedData(TicketRepository tickets, CommentRepository comments) {
    return args -> {
      if (tickets.count() > 0) return;

      var priorities = TicketPriority.values();
      var statuses = TicketStatus.values();
      String[] assignees = new String[]{null, "Alice", "Bob", "Charlie", "Dana"};

      var list = new ArrayList<Ticket>();
      for (int i = 0; i < 60; i++) {
        var t = new Ticket();
        t.setId("TCK-" + (1000 + i));
        t.setTitle(i % 7 == 0 ? "[Safari] Can’t submit form #" + i : "Ticket #" + i + ": Example issue");
        t.setDescription("Repro steps:\n1) Do a thing\n2) Observe a bug\n\nExpected: Works.\nActual: Broken.");
        t.setPriority(priorities[i % priorities.length]);
        t.setStatus(statuses[i % statuses.length]);
        t.setCreatedAt(OffsetDateTime.now().minusDays(i).withNano(0));
        t.setAssignee(assignees[i % assignees.length]);
        t.setVersion(1);
        list.add(t);
      }
      tickets.saveAll(list);

      for (int i = 0; i < list.size(); i++) {
        if (i % 3 != 0) continue;

        var t = list.get(i);

        var c1 = new Comment();
        c1.setId("CMT-" + t.getId() + "-1");
        c1.setTicket(t);
        c1.setAuthor("System");
        c1.setMessage("Initial report created.");
        c1.setCreatedAt(t.getCreatedAt().plusHours(1));
        comments.save(c1);

        if (t.getPriority() == TicketPriority.HIGH) {
          var c2 = new Comment();
          c2.setId("CMT-" + t.getId() + "-2");
          c2.setTicket(t);
          c2.setAuthor("Alice");
          c2.setMessage("Looking into this.");
          c2.setCreatedAt(t.getCreatedAt().plusHours(5));
          comments.save(c2);
        }
      }
    };
  }
}
