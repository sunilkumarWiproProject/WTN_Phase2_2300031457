package com.exam.notification.controller;

import com.exam.common.security.AuthUser;
import com.exam.common.security.CurrentUser;
import com.exam.notification.model.Notification;
import com.exam.notification.repository.NotificationRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository repo;

    public NotificationController(NotificationRepository repo) {
        this.repo = repo;
    }

    /** Personal notifications plus broadcasts for the caller's role. */
    @GetMapping("/me")
    public List<Notification> mine() {
        AuthUser u = CurrentUser.get();
        return repo.findTop50ByUserIdOrTargetRoleOrderByCreatedAtDesc(u.userId(), u.role());
    }
}
