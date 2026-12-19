export const PEER_DISCOVERY_MS = 1000;
export const PREPARE_TIMEOUT_MS = 20_000;

export type PrepareWaiter = {
  promise: Promise<boolean>;
  ready: (tabId: string) => void;
  fail: () => void;
};

export function createPrepareWaiter(
  expected: Iterable<string>,
  timeoutMs: number,
  schedule: (callback: () => void, ms: number) => number = (callback, ms) =>
    setTimeout(callback, ms) as unknown as number,
  cancel: (id: number) => void = (id) => clearTimeout(id),
): PrepareWaiter {
  const pending = new Set(expected);
  let settled = false;
  let resolve!: (ok: boolean) => void;
  const promise = new Promise<boolean>((res) => {
    resolve = res;
  });

  const finish = (ok: boolean) => {
    if (settled) return;
    settled = true;
    cancel(timer);
    resolve(ok);
  };

  const timer = schedule(() => finish(false), timeoutMs);

  if (pending.size === 0) finish(true);

  return {
    promise,
    ready(tabId: string) {
      pending.delete(tabId);
      if (pending.size === 0) finish(true);
    },
    fail() {
      finish(false);
    },
  };
}
