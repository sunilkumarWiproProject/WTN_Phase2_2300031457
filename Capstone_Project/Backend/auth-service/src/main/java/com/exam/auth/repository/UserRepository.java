package com.exam.auth.repository;

import com.exam.auth.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    java.util.List<User> findByStatusOrderByCreatedAtAsc(com.exam.auth.model.AccountStatus status);
    long countByStatus(com.exam.auth.model.AccountStatus status);
    Optional<User> findByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
}
