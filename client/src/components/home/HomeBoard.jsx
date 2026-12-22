import { resetLayoutScreen, setHomeLayout } from "../../lib/layoutPref.js";
import { HOME_SECTIONS } from "../../lib/screenLayout.js";
import { EditBoard } from "../board/EditBoard.jsx";
import { EditButton, EditDock } from "../board/EditDock.jsx";
import { useLayoutEdit } from "../board/useLayoutEdit.js";

const LOCKED = HOME_SECTIONS.filter((s) => s.locked).map((s) => s.id);
const BLANK_LINES = { upnext: "Shows while a block runs", best: "Shows after a new record" };
const START_UPNEXT = ["start", "upnext"];

/** Home's sections, arranged on Home: cards move anywhere and share lines. */
export function HomeBoard({ rows, renderSection, upNextMode, live }) {
  const edit = useLayoutEdit();
  return (
    <>
      <EditBoard
        edit={edit}
        rows={rows}
        sections={HOME_SECTIONS}
        onRows={setHomeLayout}
        renderSection={renderSection}
        locked={LOCKED}
        noJoin={live ? ["start"] : []}
        pairUp={upNextMode === "card" || upNextMode === "placeholder" ? START_UPNEXT : null}
        blankLines={BLANK_LINES}
      />
      {edit.editing ? null : (
        <EditButton rows={rows} onClick={edit.enter}>
          Edit Home
        </EditButton>
      )}
      <EditDock
        edit={edit}
        label="Edit Home"
        onReset={() => {
          edit.flipAll();
          edit.record(() => resetLayoutScreen("home"));
          edit.say("Home reset");
        }}
      />
    </>
  );
}
