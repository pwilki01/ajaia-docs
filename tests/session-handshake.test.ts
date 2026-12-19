import { describe, expect, it, vi } from "vitest";
import { createPrepareWaiter } from "@/lib/session-handshake";
import { roleCanEdit, saveAllowed, surfaceEditable } from "@/lib/editor-access";
import { shouldRestoreDraft } from "@/lib/local-draft";

describe("session prepare handshake", () => {
  it("succeeds only after every expected tab is ready", async () => {
    const waiter = createPrepareWaiter(["a", "b"], 1000);
    waiter.ready("a");
    let settled = false;
    void waiter.promise.then(() => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    waiter.ready("b");
    await expect(waiter.promise).resolves.toBe(true);
  });

  it("fails when a peer cannot save", async () => {
    const waiter = createPrepareWaiter(["a"], 1000);
    waiter.fail();
    await expect(waiter.promise).resolves.toBe(false);
  });

  it("fails when a peer never answers", async () => {
    vi.useFakeTimers();
    const waiter = createPrepareWaiter(["a"], 50);
    const pending = waiter.promise;
    await vi.advanceTimersByTimeAsync(50);
    await expect(pending).resolves.toBe(false);
    vi.useRealTimers();
  });
});

describe("editor lock contract", () => {
  it("keeps saves allowed while the surface is frozen for a session change", () => {
    expect(surfaceEditable("owner", "flushing")).toBe(false);
    expect(saveAllowed(roleCanEdit("owner"), "flushing")).toBe(true);
    expect(saveAllowed(roleCanEdit("owner"), "frozen")).toBe(false);
    expect(surfaceEditable("owner", "frozen")).toBe(false);
    expect(surfaceEditable("viewer", "open")).toBe(false);
  });
});

describe("local drafts", () => {
  it("does not restore a draft after the server revision moved", () => {
    const server = { title: "Notes", content: "<p>Hi</p>", revision: 3 };
    expect(
      shouldRestoreDraft(server, {
        title: "Notes",
        content: "<p>Hi there</p>",
        revision: 3,
      }),
    ).toBe(true);
    expect(
      shouldRestoreDraft(server, {
        title: "Notes",
        content: "<p>Hi there</p>",
        revision: 2,
      }),
    ).toBe(false);
  });
});
