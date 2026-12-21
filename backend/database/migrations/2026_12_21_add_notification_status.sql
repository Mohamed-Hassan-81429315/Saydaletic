ALTER TABLE account_notifications
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'active' AFTER body;
