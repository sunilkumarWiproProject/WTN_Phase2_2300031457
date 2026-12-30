package com.exam.common.feign;

import com.exam.common.security.JwtAuthenticationFilter;
import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Adds the internal service key (and the caller's JWT when one is present)
 * to every outgoing Feign request.
 */
@Configuration
@ConditionalOnClass(RequestInterceptor.class)
public class FeignAuthConfig {

    @Bean
    RequestInterceptor internalKeyInterceptor(@Value("${app.internal.key}") String internalKey) {
        return template -> {
            template.header(JwtAuthenticationFilter.INTERNAL_KEY_HEADER, internalKey);
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                String auth = attrs.getRequest().getHeader("Authorization");
                if (auth != null) {
                    template.header("Authorization", auth);
                }
            }
        };
    }
}
