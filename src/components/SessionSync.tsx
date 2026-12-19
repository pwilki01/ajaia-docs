"use client";

import { useEffect } from "react";
import {
  createPrepareWaiter,
  PEER_DISCOVERY_MS,
  PREPARE_TIMEOUT_MS,
  type PrepareWaiter,
} from "@/lib/session-handshake";

export const SESSION_STAMP_KEY = "ajaia-session-stamp";
export const SESSION_CHANNEL = "ajaia-docs-session";
export const SESSION_CANCEL_EVENT = "ajaia-session-cancel";
export const SESSION_PREPARE_EVENT = "ajaia-session-prepare";

type SessionMessage = {
  type:
    | "hello"
    | "hello-ack"
    | "bye"
    | "prepare"
    | "ready"
    | "prepare-failed"
    | "changed"
    | "cancel";
  tabId?: string;
  id?: string;
};

let channel: BroadcastChannel | null = null;
let tabId = "";
const peers = new Set<string>();
let prepareHandler: (() => Promise<boolean>) | null = null;
const readyWaiters = new Map<string, PrepareWaiter>();
let lockWatch: number | null = null;

function post(message: SessionMessage) {
  channel?.postMessage(message);
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function clearLockWatch() {
  if (lockWatch !== null) window.clearTimeout(lockWatch);
  lockWatch = null;
}

function armLockWatch() {
  clearLockWatch();
    lockWatch = window.setTimeout(() => {
    lockWatch = null;
    window.location.reload();
  }, PREPARE_TIMEOUT_MS);
}

async function handlePrepare(id: string) {
  let ok = true;
  try {
    if (prepareHandler) ok = await prepareHandler();
  } catch {
    ok = false;
  }
  post({ type: ok ? "ready" : "prepare-failed", id, tabId });
  if (ok && prepareHandler) armLockWatch();
}

function ensureChannel() {
  if (channel) return channel;
  tabId = crypto.randomUUID();
  channel = new BroadcastChannel(SESSION_CHANNEL);
  channel.onmessage = (event: MessageEvent<SessionMessage>) => {
    const message = event.data;
    if (!message?.type || message.tabId === tabId) return;
    if (message.type === "hello" && message.tabId) {
      peers.add(message.tabId);
      post({ type: "hello-ack", tabId });
      return;
    }
    if (message.type === "hello-ack" && message.tabId) {
      peers.add(message.tabId);
      return;
    }
    if (message.type === "bye" && message.tabId) {
      peers.delete(message.tabId);
      for (const waiter of readyWaiters.values()) waiter.ready(message.tabId);
      return;
    }
    if (message.type === "prepare" && message.id) {
      window.dispatchEvent(new Event(SESSION_PREPARE_EVENT));
      void handlePrepare(message.id);
      return;
    }
    if (message.type === "ready" && message.id && message.tabId) {
      readyWaiters.get(message.id)?.ready(message.tabId);
      return;
    }
    if (message.type === "prepare-failed" && message.id) {
      readyWaiters.get(message.id)?.fail();
      return;
    }
    if (message.type === "cancel") {
      clearLockWatch();
      window.dispatchEvent(new Event(SESSION_CANCEL_EVENT));
      return;
    }
    if (message.type === "changed") {
      clearLockWatch();
      window.location.reload();
    }
  };
  return channel;
}

async function discoverPeers() {
  peers.clear();
  post({ type: "hello", tabId });
  await delay(PEER_DISCOVERY_MS);
}

export function registerSessionPrepare(handler: (() => Promise<boolean>) | null) {
  prepareHandler = handler;
}

export async function prepareSessionChange(): Promise<void> {
  ensureChannel();
  await discoverPeers();
  const expected = new Set(peers);
  if (expected.size === 0) return;
  const id = crypto.randomUUID();
  const waiter = createPrepareWaiter(expected, PREPARE_TIMEOUT_MS, (callback, ms) =>
    window.setTimeout(callback, ms),
  );
  readyWaiters.set(id, waiter);
  post({ type: "prepare", id, tabId });
  const ok = await waiter.promise;
  readyWaiters.delete(id);
  if (!ok) {
    post({ type: "cancel", tabId });
    throw new Error("Another tab could not save before the account change.");
  }
}

export function cancelSessionChange() {
  ensureChannel();
  post({ type: "cancel", tabId });
}

export function announceSessionChange() {
  ensureChannel();
  window.localStorage.setItem(SESSION_STAMP_KEY, String(Date.now()));
  post({ type: "changed", tabId });
}

export async function changeSession(mutate: () => Promise<void>): Promise<void> {
  try {
    await prepareSessionChange();
    await mutate();
    announceSessionChange();
  } catch (error) {
    cancelSessionChange();
    throw error;
  }
}

export function SessionSync() {
  useEffect(() => {
    ensureChannel();
    post({ type: "hello", tabId });
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_STAMP_KEY) window.location.reload();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    const onHide = () => post({ type: "bye", tabId });
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("pagehide", onHide);
    return () => {
      post({ type: "bye", tabId });
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);
  return null;
}
