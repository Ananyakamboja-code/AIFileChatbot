-- Add a string array to remember every file a conversation chats with.
ALTER TABLE "conversations" ADD COLUMN "file_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Backfill existing single-file conversations into the new array.
UPDATE "conversations" SET "file_ids" = ARRAY["file_id"] WHERE "file_id" IS NOT NULL;
