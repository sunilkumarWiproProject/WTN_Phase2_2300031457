package com.exam.auth.config;

import com.exam.auth.model.AccountStatus;
import com.exam.auth.model.Role;
import com.exam.auth.model.User;
import com.exam.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Creates the first ADMIN account so that the system can be set up.
 * The initial password comes from configuration, so it is known; the administrator is therefore
 * forced to replace it at first sign-in. An existing admin that still uses that password is flagged too.
 */
@Configuration
public class AdminSeeder {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    @Bean
    CommandLineRunner seedAdmin(UserRepository users, PasswordEncoder encoder,
                                @Value("${app.admin.username}") String username,
                                @Value("${app.admin.password}") String password,
                                @Value("${app.admin.email}") String email,
                                @Value("${app.admin.force-password-change:true}") boolean forceChange) {
        return args -> {
            User admin = users.findByUsername(username).orElse(null);
            if (admin == null) {
                admin = new User();
                admin.setUsername(username);
                admin.setEmail(email);
                admin.setFullName("System Administrator");
                admin.setRole(Role.ADMIN);
                admin.setStatus(AccountStatus.ACTIVE);
                admin.setPasswordHash(encoder.encode(password));
                admin.setMustChangePassword(forceChange);
                users.save(admin);
                log.info("Created administrator '{}'{}", username, forceChange ? " (password change required at first sign-in)" : "");
            } else if (forceChange && !admin.isMustChangePassword() && encoder.matches(password, admin.getPasswordHash())) {
                admin.setMustChangePassword(true);
                users.save(admin);
                log.warn("Administrator '{}' still uses the initial password; a change is now required at next sign-in", username);
            }
        };
    }
}
