package com.klu.booking.config;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignConfig {

    @Value("${gateway.secret}")
    private String secret;

    @Bean
    public RequestInterceptor gatewaySecretInterceptor() {
        return template -> template.header("X-Gateway-Secret", secret);
    }

}