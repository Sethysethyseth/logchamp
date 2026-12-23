-- Assistants may see and fix logged sets: per-user opt-in, and one row per
-- change so every fix can be undone.
ALTER TABLE "AiConsent" ADD COLUMN "setEditsAllowedAt" TIMESTAMP(3);

CREATE TABLE "AiSetChange" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "changes" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "appliedAt" TIMESTAMP(3),
    "undoneAt" TIMESTAMP(3),

    CONSTRAINT "AiSetChange_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AiSetChange_userId_status_idx" ON "AiSetChange"("userId", "status");

ALTER TABLE "AiSetChange" ADD CONSTRAINT "AiSetChange_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
