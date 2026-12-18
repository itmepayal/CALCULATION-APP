import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getGreetingInfo,
  getGreetingPeriod,
  getMsUntilNextGreetingBoundary,
} from "../greeting";

function makeLocalDate(hour: number, minute = 0): Date {
  const d = new Date(2026, 11, 18, hour, minute, 0, 0);
  return d;
}

describe("Dynamic Greeting System", () => {
  it("classifies morning (05:00 - 11:59)", () => {
    assert.equal(getGreetingPeriod(makeLocalDate(5, 0)), "morning");
    assert.equal(getGreetingPeriod(makeLocalDate(11, 59)), "morning");
  });

  it("classifies afternoon (12:00 - 16:59)", () => {
    assert.equal(getGreetingPeriod(makeLocalDate(12, 0)), "afternoon");
    assert.equal(getGreetingPeriod(makeLocalDate(16, 59)), "afternoon");
  });

  it("classifies evening (17:00 - 20:59)", () => {
    assert.equal(getGreetingPeriod(makeLocalDate(17, 0)), "evening");
    assert.equal(getGreetingPeriod(makeLocalDate(20, 59)), "evening");
  });

  it("classifies night (21:00 - 04:59) including midnight", () => {
    assert.equal(getGreetingPeriod(makeLocalDate(21, 0)), "night");
    assert.equal(getGreetingPeriod(makeLocalDate(23, 59)), "night");
    assert.equal(getGreetingPeriod(makeLocalDate(0, 0)), "night");
    assert.equal(getGreetingPeriod(makeLocalDate(4, 59)), "night");
  });

  it("handles optional personalization and missing display name", () => {
    const withName = getGreetingInfo(makeLocalDate(9, 30), {
      displayName: "Payal Yadav",
    });
    assert.equal(withName.title, "Good Morning, Payal");
    assert.equal(withName.icon, "sunny");

    const withoutName = getGreetingInfo(makeLocalDate(22, 15));
    assert.equal(withoutName.title, "Good Night");
    assert.equal(withoutName.icon, "moon");

    const blankName = getGreetingInfo(makeLocalDate(14, 0), {
      displayName: "   ",
    });
    assert.equal(blankName.title, "Good Afternoon");
  });

  it("supports localization", () => {
    const hiMorning = getGreetingInfo(makeLocalDate(8, 0), {
      locale: "hi",
      displayName: "Payal",
    });
    assert.equal(hiMorning.title, "सुप्रभात, Payal");
  });

  it("computes exact ms until the next greeting boundary", () => {
    // 11:59:00 -> 12:00:00.250 = 60,250 ms
    const msBeforeNoon = getMsUntilNextGreetingBoundary(makeLocalDate(11, 59));
    assert.equal(msBeforeNoon, 60250);

    // 23:00:00 -> 05:00:00.250 next day = 6 hours + 250 ms
    const msBeforeMorning = getMsUntilNextGreetingBoundary(makeLocalDate(23, 0));
    assert.equal(msBeforeMorning, 6 * 3600 * 1000 + 250);
  });
});
