// Vercel preview deploys of OUR project only. The team-scoped suffix matters:
// a bare "workout-*.vercel.app" check let anyone name their own Vercel project
// "workout-whatever" and get credentialed CORS against this API.
// Vercel gives each deploy two hosts, and both are real previews:
//   workout-db-git-<branch>-<team>.vercel.app   (the branch link)
//   workout-<9 characters>-<team>.vercel.app    (that one deploy's link)
const PREVIEW_HOST =
  /^workout-(?:db-[a-z0-9-]+|[a-z0-9]{9})-sethysethyseths-projects\.vercel\.app$/;

function isAllowedVercelPreviewOrigin(origin) {
  try {
    const u = new URL(origin);
    return u.protocol === "https:" && !u.port && PREVIEW_HOST.test(u.hostname);
  } catch {
    return false;
  }
}

module.exports = { isAllowedVercelPreviewOrigin };
