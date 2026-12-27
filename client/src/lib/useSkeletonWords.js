import { useEffect, useState } from "react";

/* The same timing as LoadingState's skeletons. */
const WORDS_MS = 2500;
const SLOW_MS = 4400;

/** The words under a skeleton: nothing for the first 2.5 s, then "Loading", then that it is slow. */
export function useSkeletonWords(label = "Loading…", slowLabel = "Taking longer than usual…") {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const words = setTimeout(() => setStage(1), WORDS_MS);
    const slow = setTimeout(() => setStage(2), SLOW_MS);
    return () => {
      clearTimeout(words);
      clearTimeout(slow);
    };
  }, []);
  return [null, label, slowLabel][stage];
}
