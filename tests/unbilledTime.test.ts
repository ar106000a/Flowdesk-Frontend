import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatMinutes,
  groupByTask,
  minutesToHours,
  toLineItems,
} from "../src/lib/unbilledTime.ts";

const log = (id: string, task: string, minutes: number) => ({
  id,
  task_id: task,
  task_title: `Task ${task}`,
  minutes,
  description: null,
  logged_at: "2026-12-01",
});

test("hours are rounded to two decimals", () => {
  assert.equal(minutesToHours(90), 1.5);
  assert.equal(minutesToHours(20), 0.33);
  assert.equal(minutesToHours(1), 0.02);
});

test("groups entries by task, keeping their order", () => {
  const groups = groupByTask([log("1", "a", 30), log("2", "b", 5), log("3", "a", 15)]);
  assert.deepEqual(
    groups.map((g) => [g.title, g.minutes, g.logs.map((l) => l.id)]),
    [["Task a", 45, ["1", "3"]], ["Task b", 5, ["2"]]],
  );
});

test("makes one line per task that carries its entries", () => {
  // 20 + 20 + 20 minutes is one hour, not three times 0.33
  const logs = [log("1", "a", 20), log("2", "a", 20), log("3", "a", 20), log("4", "b", 90)];
  assert.deepEqual(toLineItems(logs, "80"), [
    { description: "Task a", quantity: "1", unit_price: "80", time_log_ids: ["1", "2", "3"] },
    { description: "Task b", quantity: "1.5", unit_price: "80", time_log_ids: ["4"] },
  ]);
});

test("formats durations", () => {
  assert.equal(formatMinutes(0), "0h");
  assert.equal(formatMinutes(45), "45m");
  assert.equal(formatMinutes(120), "2h");
  assert.equal(formatMinutes(95), "1h 35m");
});
