import { useEffect, useState } from "react";
import api from "../../lib/api";
import {
  formatMinutes,
  groupByTask,
  toLineItems,
} from "../../lib/unbilledTime";
import type { UnbilledTime, UnbilledTimeLog } from "../../types";
import type { LineItemDraft } from "./InvoiceLineItem";
import styles from "./ImportTimePanel.module.css";

interface ImportTimePanelProps {
  projectId: string;
  currency: string;
  // Entries already on this draft, so they are not offered twice
  usedLogIds: string[];
  onImport: (items: Omit<LineItemDraft, "id">[]) => void;
  onCancel: () => void;
}

export function ImportTimePanel({
  projectId,
  currency,
  usedLogIds,
  onImport,
  onCancel,
}: ImportTimePanelProps) {
  const [logs, setLogs] = useState<UnbilledTimeLog[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [rate, setRate] = useState("");

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const res = await api.get<{ data: UnbilledTime }>(
          `/api/projects/${projectId}/time/unbilled`,
        );
        if (isMounted) setLogs(res.data.data.logs);
      } catch {
        if (isMounted) setLoadFailed(true);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [projectId]);

  if (loadFailed || !logs) {
    return (
      <div className={styles.panel}>
        <p className={styles.message} role="status">
          {loadFailed
            ? "Could not load unbilled time. Close this and try again."
            : "Loading unbilled time..."}
        </p>
      </div>
    );
  }

  const available = logs.filter((log) => !usedLogIds.includes(log.id));
  const chosen = available.filter((log) => selected.has(log.id));
  const chosenMinutes = chosen.reduce((sum, log) => sum + log.minutes, 0);
  const canImport = chosen.length > 0 && parseFloat(rate) > 0;

  function setChecked(entries: UnbilledTimeLog[], checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const { id } of entries) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  if (available.length === 0) {
    return (
      <div className={styles.panel}>
        <p className={styles.message}>
          No unbilled time left. Billable hours you log on tasks show up here.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <label className={styles.selectAll}>
        <input
          type="checkbox"
          checked={chosen.length === available.length}
          onChange={(e) => setChecked(available, e.target.checked)}
        />
        Select all
      </label>

      <div className={styles.groups}>
        {groupByTask(available).map((group) => (
          <fieldset key={group.taskId} className={styles.group}>
            <legend className={styles.srOnly}>{group.title}</legend>
            <label className={styles.task}>
              <input
                type="checkbox"
                checked={group.logs.every((log) => selected.has(log.id))}
                onChange={(e) => setChecked(group.logs, e.target.checked)}
              />
              <span className={styles.text}>{group.title}</span>
              <span>{formatMinutes(group.minutes)}</span>
            </label>
            {group.logs.map((log) => (
              <label key={log.id} className={styles.entry}>
                <input
                  type="checkbox"
                  checked={selected.has(log.id)}
                  onChange={(e) => setChecked([log], e.target.checked)}
                />
                <span>{log.logged_at}</span>
                <span className={styles.text}>
                  {log.description || "No description"}
                </span>
                <span>{formatMinutes(log.minutes)}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <div className={styles.footer}>
        <label className={styles.rate}>
          Hourly rate ({currency})
          <input
            type="number"
            min="0"
            step="any"
            placeholder="0.00"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>
          Close
        </button>
        <button
          type="button"
          className={styles.importBtn}
          disabled={!canImport}
          onClick={() => onImport(toLineItems(chosen, rate))}
        >
          Import {formatMinutes(chosenMinutes)}
        </button>
      </div>
    </div>
  );
}
