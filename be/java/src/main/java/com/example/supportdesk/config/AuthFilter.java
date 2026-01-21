package com.example.supportdesk.config;

import com.example.supportdesk.api.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class AuthFilter extends OncePerRequestFilter {

  @Value("${auth.bearer-token:dev-token}")
  private String expectedToken;

  private final ObjectMapper om = new ObjectMapper();

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    var p = request.getRequestURI();
    return p.startsWith("/swagger-ui") || p.startsWith("/v3/api-docs") || p.startsWith("/health");
  }

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    var auth = request.getHeader(HttpHeaders.AUTHORIZATION);
    if (auth == null || !auth.toLowerCase().startsWith("bearer ")) {
      unauthorized(response);
      return;
    }
    var token = auth.substring("bearer ".length()).trim();
    if (!expectedToken.equals(token)) {
      unauthorized(response);
      return;
    }
    filterChain.doFilter(request, response);
  }

  private void unauthorized(HttpServletResponse response) throws IOException {
    response.setStatus(401);
    response.setContentType("application/json");
    om.writeValue(response.getOutputStream(), ApiError.simple("UNAUTHORIZED", "Missing or invalid bearer token"));
  }
}
