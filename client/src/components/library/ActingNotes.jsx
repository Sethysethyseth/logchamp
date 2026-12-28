import { ErrorMessage } from "../ErrorMessage.jsx";

/** How the last thing you did here went (lib/useActing.js). */
export function ActingNotes({ acting }) {
  return (
    <>
      <ErrorMessage error={acting.error} />
      {acting.success ? (
        <p className="card sv-said mx-fade-in" role="status">
          {acting.success}
        </p>
      ) : null}
    </>
  );
}
