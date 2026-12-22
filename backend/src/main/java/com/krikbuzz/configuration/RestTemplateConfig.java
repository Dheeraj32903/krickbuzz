package com.krikbuzz.configuration;

import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;

@Configuration
public class RestTemplateConfig {

    @Value("${app.ai.connect-timeout-ms:3000}")
    private int connectTimeoutMs;

    @Value("${app.ai.read-timeout-ms:10000}")
    private int readTimeoutMs;

    @Value("${app.ai.internal-key:}")
    private String internalApiKey;

    @Bean
    public RestTemplate aiRestTemplate(RestTemplateBuilder builder) {
        ClientHttpRequestInterceptor authInterceptor = (request, body, execution) -> {
            if (internalApiKey != null && !internalApiKey.isBlank()) {
                request.getHeaders().set("X-Internal-Key", internalApiKey);
            }
            return execution.execute(request, body);
        };

        return builder
                .requestFactory(() -> {
                    SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
                    factory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
                    factory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
                    return factory;
                })
                .additionalInterceptors(authInterceptor)
                .build();
    }
}
