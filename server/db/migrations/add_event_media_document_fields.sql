-- Migration: Add document support fields to event_media table
-- Date: 2026-12-14

-- Add new columns to event_media table
ALTER TABLE event_media ADD COLUMN file_name TEXT;
ALTER TABLE event_media ADD COLUMN file_size INTEGER;
ALTER TABLE event_media ADD COLUMN mime_type TEXT;

-- Note: SQLite doesn't support modifying enum constraints on existing columns
-- The 'type' column already exists and will accept 'document' as a value
-- No schema change needed, just application-level validation via Zod
