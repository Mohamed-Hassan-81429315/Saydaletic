CREATE TABLE pharmacy_staff (
    user_id BIGINT UNSIGNED NOT NULL,
    pharmacy_id BIGINT UNSIGNED NOT NULL,
    created_by BIGINT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    KEY pharmacy_staff_pharmacy_id_index (pharmacy_id),
    CONSTRAINT pharmacy_staff_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT pharmacy_staff_pharmacy_id_foreign
        FOREIGN KEY (pharmacy_id) REFERENCES pharmacies (id) ON DELETE CASCADE,
    CONSTRAINT pharmacy_staff_created_by_foreign
        FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE staff_qr_badges (
    user_id BIGINT UNSIGNED NOT NULL,
    pharmacy_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL,
    issued_by BIGINT UNSIGNED NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (user_id),
    UNIQUE KEY staff_qr_badges_token_hash_unique (token_hash),
    KEY staff_qr_badges_pharmacy_id_index (pharmacy_id),
    KEY staff_qr_badges_expiry_index (expires_at, revoked_at),
    CONSTRAINT staff_qr_badges_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT staff_qr_badges_pharmacy_id_foreign
        FOREIGN KEY (pharmacy_id) REFERENCES pharmacies (id) ON DELETE CASCADE,
    CONSTRAINT staff_qr_badges_issued_by_foreign
        FOREIGN KEY (issued_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
