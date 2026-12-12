import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useStore } from "@/lib/store";
import { describeAuthError } from "@/lib/firebaseService";

describe("describeAuthError", () => {
  it("maps known Firebase codes to readable messages and never leaks raw codes", () => {
    expect(describeAuthError({ code: "auth/email-already-in-use" })).toMatch(/already exists/);
    expect(describeAuthError({ code: "auth/invalid-credential" })).toBe("Email or password is incorrect.");
    expect(describeAuthError({ code: "auth/something-new" })).toBe("Something went wrong. Please try again.");
    expect(describeAuthError(new Error("boom"))).not.toContain("auth/");
  });
});

afterEach(() => {
  localStorage.clear();
});

// Object.keys(localStorage) is unreliable in this test environment, so read by index.
const storageEntries = (): [string, string][] =>
  Array.from({ length: localStorage.length }, (_, i) => {
    const k = localStorage.key(i) as string;
    return [k, localStorage.getItem(k) ?? ""];
  });

describe("addSkill", () => {
  it("assigns an id and keeps sportId so the skill can be filtered and deleted", () => {
    const { result } = renderHook(() => useStore());
    act(() => {
      result.current.addSkill({ name: "3-Point %", sportId: "Basketball", category: "Accuracy" });
    });
    const skill = result.current.store.skills[0];
    expect(skill.id).toBeTruthy();
    expect(skill.sportId).toBe("Basketball");
    expect(skill.entries).toEqual([]);

    act(() => result.current.deleteSkill(skill.id));
    expect(result.current.store.skills).toHaveLength(0);
  });
});

describe("registerUser", () => {
  it("never writes a password or password hash to localStorage", () => {
    const { result } = renderHook(() => useStore());
    const password = "pässwörd🏀日本";
    act(() => {
      result.current.registerUser("athlete", "a@example.com");
    });

    const all = storageEntries().map(([k, v]) => `${k}=${v}`).join("\n");
    expect(all).toContain("athlete");
    expect(all).not.toContain("passwordHash");
    expect(all).not.toContain(password);
  });

  it("removes a passwordHash left behind by an older version when the store is read", () => {
    // Seed through the store's own write path so the storage key matches.
    const { result } = renderHook(() => useStore());
    act(() => {
      result.current.registerUser("old", "o@example.com");
    });
    const storageKey = storageEntries()[0][0];
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    data.user = { username: "old", email: "o@example.com", passwordHash: "b2xk", createdAt: "x" };
    localStorage.setItem(storageKey, JSON.stringify(data));

    const { result: reread } = renderHook(() => useStore());
    expect(reread.current.store.user?.username).toBe("old");
    expect(reread.current.store.user).not.toHaveProperty("passwordHash");
    expect(localStorage.getItem(storageKey)).not.toContain("passwordHash");
  });
});
