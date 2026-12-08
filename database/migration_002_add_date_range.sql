-- Migration 002: Add `from_date` and `to_date` (nullable DATE) to `qr_records`
-- Safe, non-destructive migration; existing records retain NULL.

USE `qr-generator`;

ALTER TABLE `qr_records`
  ADD COLUMN IF NOT EXISTS `from_date` DATE NULL AFTER `report_generation_date`,
  ADD COLUMN IF NOT EXISTS `to_date` DATE NULL AFTER `from_date`;
