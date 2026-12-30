package com.exam.auth.model;

/**
 * ACTIVE   - can sign in (students, admin-created accounts, approved faculty)
 * PENDING  - self-registered faculty waiting for an administrator
 * REJECTED - faculty registration refused by an administrator
 */
public enum AccountStatus {
    ACTIVE, PENDING, REJECTED
}
