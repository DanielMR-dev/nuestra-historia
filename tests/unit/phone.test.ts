import { expect, it, vi } from "vitest";
import { PhoneAlert } from "../../src/game/phone.ts";

it("announces once, clears on completion, and restores an unread message", () => {
  vi.useFakeTimers();
  try {
    const display = vi.fn();
    const phone = new PhoneAlert(display);
    phone.sync(true, 4000);
    phone.sync(true, 4000);
    vi.advanceTimersByTime(4000);
    expect(display.mock.calls).toEqual([[true, true]]);
    phone.arrive();
    expect(display).toHaveBeenCalledTimes(1);
    phone.sync(false, 0);
    expect(display).toHaveBeenLastCalledWith(false, false);
    phone.sync(true, 0);
    expect(display).toHaveBeenLastCalledWith(true, false);
    phone.clear();
    phone.sync(true, 4000);
    phone.clear();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
