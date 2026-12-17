ALTER TABLE pharmacies
    MODIFY status ENUM('review', 'active', 'suspended', 'rejected') NOT NULL DEFAULT 'review';
