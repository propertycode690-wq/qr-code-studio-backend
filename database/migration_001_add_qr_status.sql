-- Phase 2 Schema Migration: Add `status` column and index to `qr_records`
-- Safe to run on an existing database where `qr_records` was created in Phase 1.

USE `qr-generator`;

ALTER TABLE `qr_records`
  ADD COLUMN IF NOT EXISTS `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active' AFTER `report_generation_date`,
  ADD INDEX IF NOT EXISTS `idx_qr_records_status` (`status`);
