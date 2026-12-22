const { isAllowedVercelPreviewOrigin: ok } = require("../../src/lib/previewOrigin");

const TEAM = "sethysethyseths-projects.vercel.app";

describe("isAllowedVercelPreviewOrigin", () => {
  test.each([
    `https://workout-db-git-dev-${TEAM}`,
    `https://workout-db-git-claude-fervent-e-8c1afd-${TEAM}`,
    `https://workout-o3953cryn-${TEAM}`,
    `https://workout-ca8dlmz2g-${TEAM}`,
  ])("allows %s", (origin) => expect(ok(origin)).toBe(true));

  test.each([
    "https://workout-o3953cryn.vercel.app",
    "https://workout-o3953cryn-someone-projects.vercel.app",
    `https://workout-o3953cryn-${TEAM}.evil.com`,
    `https://evil-workout-o3953cryn-${TEAM}`,
    `https://workout-other-app-${TEAM}`,
    `http://workout-o3953cryn-${TEAM}`,
    `https://workout-o3953cryn-${TEAM}:8443`,
    "null",
    undefined,
  ])("refuses %s", (origin) => expect(ok(origin)).toBe(false));
});
