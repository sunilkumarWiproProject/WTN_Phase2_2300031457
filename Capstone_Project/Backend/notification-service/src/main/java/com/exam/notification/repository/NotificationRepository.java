package com.exam.notification.repository;

import com.exam.notification.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop50ByUserIdOrTargetRoleOrderByCreatedAtDesc(Long userId, String targetRole);
}
