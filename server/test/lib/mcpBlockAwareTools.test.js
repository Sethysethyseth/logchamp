const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { InMemoryTransport } = require("@modelcontextprotocol/sdk/inMemory.js");
const { createMcpServerForUser } = require("../../src/ai/mcpServer");

const BOUND_EMAIL = "seth@example.com";
const CLOSURE_USER_ID = "user-closure";

const parse = (result) => JSON.parse(result.content[0].text);

async function withMcpClient(deps, fn) {
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  const server = createMcpServerForUser(CLOSURE_USER_ID, BOUND_EMAIL, deps);
  const client = new Client({ name: "ba1-test", version: "1.0.0" });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  try {
    return await fn(client);
  } finally {
    await client.close();
    await server.close();
  }
}

function fakeDeps() {
  return {
    loadSummary: jest.fn(async () => ({
      perExercise: [],
      meta: { effortCoverage: 1, honestyNotes: [] },
    })),
    loadExerciseDetail: jest.fn(async () => ({ name: "Bench" })),
    loadExerciseRoster: jest.fn(async () => ({ exercises: [] })),
    loadRecentSessions: jest.fn(async () => ({ sessions: [] })),
    loadBlockRuns: jest.fn(async () => ({ runs: [{ id: 4 }] })),
    loadBlockSummary: jest.fn(async (_, id) => (id === 4 ? { id } : null)),
  };
}

const range = { from: "2026-06-01", to: "2026-06-15" };

describe("MCP block-aware tools", () => {
  test("both new tools are listed read-only", async () => {
    await withMcpClient({}, async (client) => {
      const { tools } = await client.listTools();
      for (const name of ["list_blocks", "get_block_progress"]) {
        expect(tools.find((t) => t.name === name).annotations).toEqual(
          expect.objectContaining({
            readOnlyHint: true,
            destructiveHint: false,
          })
        );
      }
    });
  });

  test("loaders get the closure user id even when arguments carry a userId", async () => {
    const deps = fakeDeps();
    await withMcpClient(deps, async (client) => {
      const calls = [
        ["get_training_summary", range],
        ["get_exercise_detail", { exerciseId: "x", ...range }],
        ["list_exercises", {}],
        ["get_recent_sessions", {}],
        ["list_blocks", {}],
        ["get_block_progress", { blockRunId: 4 }],
      ];
      for (const [name, args] of calls) {
        const result = await client.callTool({
          name,
          arguments: { ...args, userId: "someone-else" },
        });
        expect(result.isError).not.toBe(true);
      }
    });
    for (const loader of Object.values(deps)) {
      expect(loader).toHaveBeenCalled();
      for (const call of loader.mock.calls) {
        expect(call[0]).toBe(CLOSURE_USER_ID);
      }
    }
  });

  test.each([
    [{}, "all"],
    [{ scope: "regular" }, "regular"],
  ])("scope reaches the loader (%j)", async (args, scope) => {
    const deps = fakeDeps();
    await withMcpClient(deps, async (client) => {
      await client.callTool({
        name: "get_training_summary",
        arguments: { ...range, ...args },
      });
      await client.callTool({
        name: "get_exercise_detail",
        arguments: { exerciseId: "x", ...range, ...args },
      });
      await client.callTool({ name: "list_exercises", arguments: args });
    });
    // The second summary call is the detail tool's coverage lookup.
    expect(deps.loadSummary.mock.calls.map((c) => c[1].scope)).toEqual([
      scope,
      scope,
    ]);
    expect(deps.loadExerciseDetail.mock.calls[0][1].scope).toBe(scope);
    expect(deps.loadExerciseRoster.mock.calls[0][1].scope).toBe(scope);
  });

  test("get_block_progress for a missing run is a Block not found error", async () => {
    await withMcpClient(fakeDeps(), async (client) => {
      for (const blockRunId of [99, -1, 3000000000]) {
        const result = await client.callTool({
          name: "get_block_progress",
          arguments: { blockRunId },
        });
        expect(result.isError).toBe(true);
        expect(parse(result).error).toBe("Block not found");
      }
    });
  });
});
