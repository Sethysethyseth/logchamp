-- Drop sets: the lighter steps after a set, [{ "weight": 120, "reps": 8 }].
-- The row itself stays the starting weight and reps. Null = not a drop set.
ALTER TABLE "WorkoutSet" ADD COLUMN "drops" JSONB;
