-- CreateTable
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uq_users_email`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `qr_records` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `unique_qr_id` CHAR(36) NOT NULL,
    `account_number` VARCHAR(64) NOT NULL,
    `account_name` VARCHAR(150) NOT NULL,
    `opening_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    `closing_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    `report_generation_date` DATE NOT NULL,
    `from_date` DATE NULL,
    `to_date` DATE NULL,
    `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    `created_by` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uq_qr_records_unique_qr_id`(`unique_qr_id`),
    INDEX `idx_qr_records_account_number`(`account_number`),
    INDEX `idx_qr_records_report_date`(`report_generation_date`),
    INDEX `idx_qr_records_status`(`status`),
    INDEX `fk_qr_records_created_by`(`created_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `qr_records` ADD CONSTRAINT `fk_qr_records_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
