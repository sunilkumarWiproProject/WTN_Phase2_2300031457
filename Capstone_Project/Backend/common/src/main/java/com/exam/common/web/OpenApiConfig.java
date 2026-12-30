package com.exam.common.web;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * OpenAPI (Swagger) description shared by every business service.
 * The server URL is the API gateway, so "Try it out" in Swagger UI goes through the gateway
 * exactly like the web app does. Use the Authorize button with a token from POST /api/auth/login.
 */
@Configuration
@ConditionalOnClass(OpenAPI.class)
public class OpenApiConfig {

    public static final String BEARER = "bearerAuth";

    @Bean
    OpenAPI serviceOpenApi(@Value("${spring.application.name}") String name,
                           @Value("${info.app.module:}") String module,
                           @Value("${info.app.description:}") String description,
                           @Value("${app.gateway-url:http://localhost:9000}") String gatewayUrl) {
        String text = (module.isBlank() ? "" : "**Module:** " + module + "\n\n") + description
                + "\n\nCall `POST /api/auth/login` (auth-service), copy the `token` from the response, "
                + "click **Authorize** and paste it. Requests are sent through the API gateway.";
        return new OpenAPI()
                .info(new Info()
                        .title("Online Examination System - " + name)
                        .version("1.0.0")
                        .description(text))
                .servers(List.of(new Server().url(gatewayUrl).description("API gateway")))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")
                        .description("JWT from POST /api/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }

    /** Service-to-service endpoints are not reachable through the gateway, so they are not documented. */
    @Bean
    org.springdoc.core.customizers.OpenApiCustomizer hideInternalEndpoints() {
        return api -> {
            if (api.getPaths() != null) {
                api.getPaths().keySet().removeIf(p -> p.startsWith("/internal/"));
            }
        };
    }
}
