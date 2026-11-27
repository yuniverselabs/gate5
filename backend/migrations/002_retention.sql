ALTER TABLE relay_messages ADD COLUMN redacted_at TEXT;
ALTER TABLE message_translations ADD COLUMN redacted_at TEXT;
ALTER TABLE response_drafts ADD COLUMN redacted_at TEXT;
ALTER TABLE message_revisions ADD COLUMN redacted_at TEXT;
