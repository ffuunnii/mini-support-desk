package com.example.supportdesk.config;

import io.swagger.v3.oas.models.*;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
  @Bean
  public OpenAPI openAPI() {
    var scheme = new SecurityScheme()
        .type(SecurityScheme.Type.HTTP)
        .scheme("bearer")
        .bearerFormat("JWT")
        .description("Use token: dev-token");

    return new OpenAPI()
        .info(new Info().title("Mini Support Desk API (Java)").version("1.0.0"))
        .components(new Components().addSecuritySchemes("bearerAuth", scheme))
        .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
  }
}
