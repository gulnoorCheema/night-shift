import { describe, it, expect, beforeEach, vi } from "vitest";
import { save, load, DEFAULT_STATE, STORAGE_KEY, type PersistedState } from "../persistence";
import { INITIAL_TIMER_STATE } from "../timer";

// ---------------------------------------------------------------------------
// Mock localStorage
// ---------------------------------------------------------------------------

const localStorageData: Record<string, string> = {};

const localStorageMock = {
  getItem: vi.fn((key: string) => localStorageData[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { localStorageData[key] = value; }),
  removeItem: vi.fn((key: string) => { delete localStorageData[key]; }),
  clear: vi.fn(() => { Object.keys(localStorageData).forEach((k) => delete localStorageData[k]); }),
  length: 0,
  key: vi.fn(() => null),
};

vi.stubGlobal("localStorage", localStorageMock);

beforeEach(() => {
  localStorageMock.clear();
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// save + load round-trip
// ---------------------------------------------------------------------------
describe("save + load", () => {
  it("round-trip: load(save(x)) deep-equals x", () => {
    const state: PersistedState = {
      ...DEFAULT_STATE,
      history: [
        {
          task: "Essay",
          plannedMinutes: 25,
          focusedMinutes: 24,
          ghosts: 1,
          startedAt: 1_000_000,
          endedAt: 1_024_000,
          abandoned: false,
        },
      ],
      introSeenOn: "2024-01-15",
    };
    save(state);
    expect(load()).toEqual(state);
  });

  it("round-trip with active timer state", () => {
    const state: PersistedState = {
      ...DEFAULT_STATE,
      active: {
        ...INITIAL_TIMER_STATE,
        phase: "paused",
        durationMs: 25 * 60 * 1000,
        endsAt: null,
        remainingMs: 10 * 60 * 1000,
        task: "Maths",
      },
    };
    save(state);
    expect(load()).toEqual(state);
  });
});

// ---------------------------------------------------------------------------
// load — missing or corrupt data
// ---------------------------------------------------------------------------
describe("load with corrupt / missing data", () => {
  it("returns DEFAULT_STATE when no key exists", () => {
    expect(load()).toEqual(DEFAULT_STATE);
  });

  it("returns DEFAULT_STATE for arbitrary string without throwing", () => {
    localStorageData[STORAGE_KEY] = "not valid json {{";
    expect(() => load()).not.toThrow();
    expect(load()).toEqual(DEFAULT_STATE);
  });

  it("returns DEFAULT_STATE for a valid JSON object with wrong schema", () => {
    localStorageData[STORAGE_KEY] = JSON.stringify({ version: 99, foo: "bar" });
    expect(load()).toEqual(DEFAULT_STATE);
  });

  it("returns DEFAULT_STATE for null JSON", () => {
    localStorageData[STORAGE_KEY] = "null";
    expect(load()).toEqual(DEFAULT_STATE);
  });

  it("returns DEFAULT_STATE when version is wrong", () => {
    localStorageData[STORAGE_KEY] = JSON.stringify({ ...DEFAULT_STATE, version: 2 });
    expect(load()).toEqual(DEFAULT_STATE);
  });
});

// ---------------------------------------------------------------------------
// save — silent failure when localStorage throws
// ---------------------------------------------------------------------------
describe("save with unavailable storage", () => {
  it("does not throw when setItem throws", () => {
    localStorageMock.setItem.mockImplementationOnce(() => { throw new Error("QuotaExceeded"); });
    expect(() => save(DEFAULT_STATE)).not.toThrow();
  });
});
