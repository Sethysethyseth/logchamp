import { HOSTED_AI } from "../../lib/featureFlags.js";

export function AiConsentFacts() {
  return (
    <ul className="ai-facts">
      <li>
        <strong>What it unlocks.</strong> Answers inside an AI assistant you already use, and AI file
        fixes on block import{HOSTED_AI ? "" : " with your own Anthropic key"}.
      </li>
      <li>
        <strong>What leaves LogChamp.</strong> Your AI assistant gets your computed summary: totals,
        trends, personal records, and how complete your effort data is. An AI file fix sends
        that file.
      </li>
      <li>
        <strong>What stays here.</strong> Your password. Your individual sets, plans and notes
        stay here too, unless you switch them on. An assistant is told your account email, weight
        unit and time zone, so it can say whose training it is reading and get the numbers right.
      </li>
      <li>
        <strong>What it can change.</strong> Only what you turn on: drafts of blocks and workouts
        you review before they're used, and fixes to sets you say yes to. You can undo a fix. It can't log
        workouts or delete anything.
      </li>
    </ul>
  );
}
