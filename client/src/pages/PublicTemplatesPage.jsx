import { Navigate } from "react-router-dom";

/** Kept for bookmarks and old links: other lifters' programs are on Blocks. */
export function PublicTemplatesPage() {
  return <Navigate to="/blocks" replace />;
}
