import { describe, it, expect, beforeEach } from "vitest";
import { lastSearchSignal, updateLastSearch } from "./index";

describe("Global Store Signals", () => {
  beforeEach(() => {
    lastSearchSignal.value = ""; // Reset state
  });

  it("should update the lastSearchSignal", () => {
    updateLastSearch("?q=bug");
    expect(lastSearchSignal.value).toBe("?q=bug");
  });
});
