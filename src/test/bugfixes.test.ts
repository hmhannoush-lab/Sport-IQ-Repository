import { afterEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useStore } from "@/lib/store";

afterEach(() => {
  localStorage.clear();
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

describe("registerUser / loginUser", () => {
  it("does not throw for passwords with non-Latin-1 characters and can log in again", () => {
    const { result } = renderHook(() => useStore());
    const password = "pässwörd🏀日本";
    expect(() => {
      act(() => {
        result.current.registerUser("athlete", "a@example.com", password);
      });
    }).not.toThrow();

    expect(result.current.loginUser("athlete", password)).toBe(true);
    expect(result.current.loginUser("athlete", "wrong")).toBe(false);
  });
});
