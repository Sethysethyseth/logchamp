import { Link } from "react-router-dom";
import { pullUpPage } from "../../lib/glance.js";

/**
 * Under the arena on Library: your block, what to do with it, and the way to
 * the others. `block`: { label, name, line, go, to?, onGo? } or null with none.
 */
export function LibraryGlance({ block, count, busy }) {
  if (!block) {
    return (
      <div className="glance__box">
        <i className="glance__edge" data-x="" aria-hidden="true" />
        <span className="glance__head" data-x="">
          No blocks yet
        </span>
        <span className="glance__note" data-x="">
          Blocks are multi-week plans. Build one, or bring one in from a sheet.
        </span>
        <span className="glance__actions" data-x="">
          <Link className="btn" to="/create-template?type=block">
            New block
          </Link>
          <Link className="btn btn-secondary" to="/blocks/import">
            Import
          </Link>
        </span>
      </div>
    );
  }
  return (
    <>
      <div className="glance__box">
        <i className="glance__edge" data-x="" aria-hidden="true" />
        <span className="glance__label" data-x="">
          {block.label}
        </span>
        <span className="glance__head">
          <span data-g="block">{block.name}</span>
        </span>
        <span className="glance__note" data-x="">
          {block.line}
        </span>
        <span className="glance__actions" data-x="">
          {block.to ? (
            <Link className="btn" to={block.to}>
              {block.go}
            </Link>
          ) : (
            <button type="button" className="btn" disabled={busy} onClick={block.onGo}>
              {block.go}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={pullUpPage}>
            Pick another
          </button>
        </span>
      </div>
      <p className="glance__line glance__links">
        <Link to="/create-template?type=block">
          <span data-g="new">New block</span>
        </Link>
        <Link to="/blocks/import">
          <span data-g="import">Import</span>
        </Link>
        <button type="button" onClick={pullUpPage} data-x="">
          {count}
          <i className="glance__chev" aria-hidden="true" />
        </button>
      </p>
    </>
  );
}
