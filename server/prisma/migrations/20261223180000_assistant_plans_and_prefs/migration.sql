-- Weight unit and time zone per account, workout drafts from assistants, and
-- the opt-in for assistants to read plans and notes.
CREATE TABLE "UserPrefs" (
    "userId" TEXT NOT NULL,
    "weightUnit" TEXT,
    "timeZone" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPrefs_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "UserPrefs" ADD CONSTRAINT "UserPrefs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AiConsent" ADD COLUMN "plansAllowedAt" TIMESTAMP(3);

ALTER TABLE "WorkoutTemplate" ADD COLUMN "isDraft" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "WorkoutTemplate" ADD COLUMN "source" TEXT;
