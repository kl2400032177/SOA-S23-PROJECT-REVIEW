package com.klu.gateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;

@Component
public class JwtAuthGatewayFilterFactory extends AbstractGatewayFilterFactory<Object> {

    @Value("${jwt.secret}")
    private String secret;

    public JwtAuthGatewayFilterFactory() {
        super(Object.class);
    }

    @Override
    public GatewayFilter apply(Object config) {
        return (exchange, chain) -> {
            ServerHttpRequest request = exchange.getRequest();

            String authHeader = request.getHeaders().getFirst("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }

            Claims claims;
            try {
                SecretKey key = Keys.hmacShaKeyFor(secret.getBytes());
                claims = Jwts.parser()
                        .verifyWith(key)
                        .build()
                        .parseSignedClaims(authHeader.substring(7))
                        .getPayload();
            } catch (Exception e) {
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }

            String role = claims.get("role", String.class);

            String path = request.getURI().getPath();
            if (path.length() > 1 && path.endsWith("/")) {
                path = path.substring(0, path.length() - 1);
            }

            if (!isAllowed(role, request.getMethod(), path)) {
                exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
                return exchange.getResponse().setComplete();
            }

            // Pass the verified identity downstream (overrides anything the client sent)
            ServerHttpRequest mutated = request.mutate()
                    .header("X-User-Email", claims.getSubject())
                    .header("X-User-Role", role)
                    .build();

            return chain.filter(exchange.mutate().request(mutated).build());
        };
    }

    private boolean isAllowed(String role, HttpMethod method, String path) {
        if ("PROPERTY_ADMIN".equals(role)) {
            return true;
        }
        // User management is admin only
        if (path.equals("/api/users") || path.startsWith("/api/users/")) {
            return false;
        }
        // Guests can read rooms, but not create, change or delete them
        if (path.startsWith("/api/rooms") && !HttpMethod.GET.equals(method)) {
            return false;
        }
        // Listing every booking is admin only
        if (path.equals("/api/bookings") && HttpMethod.GET.equals(method)) {
            return false;
        }
        return true;
    }

}