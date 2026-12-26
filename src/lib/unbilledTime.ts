import type { UnbilledTimeLog } from "../types";

export interface TaskGroup {
  taskId: string;
  title: string;
  minutes: number;
  logs: UnbilledTimeLog[];
}

export function minutesToHours(minutes: number) {
  return Math.round((minutes / 60) * 100) / 100;
}

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0 && m > 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function groupByTask(logs: UnbilledTimeLog[]): TaskGroup[] {
  const groups = new Map<string, TaskGroup>();
  for (const log of logs) {
    const group = groups.get(log.task_id) ?? {
      taskId: log.task_id,
      title: log.task_title,
      minutes: 0,
      logs: [],
    };
    group.minutes += log.minutes;
    group.logs.push(log);
    groups.set(log.task_id, group);
  }
  return [...groups.values()];
}

// One invoice line per task. Minutes are added up before rounding, so many
// short entries do not each lose a fraction.
export function toLineItems(logs: UnbilledTimeLog[], rate: string) {
  return groupByTask(logs).map((group) => ({
    description: group.title,
    quantity: String(minutesToHours(group.minutes)),
    unit_price: rate,
    time_log_ids: group.logs.map((log) => log.id),
  }));
}
