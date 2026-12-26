import { useEffect, useState } from "react";
import api from "../lib/api";
import { useSocket } from "./UseSocket";
import type { UnbilledTime } from "../types";

// Total unbilled minutes for a project, kept current as time is logged.
// Null until it loads. It is only a hint in the header, so a failed load
// hides it instead of showing an error.
export function useUnbilledTime(projectId: string | undefined) {
  const { socket } = useSocket();
  const [loaded, setLoaded] = useState<{
    projectId: string;
    minutes: number;
  } | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let latest = 0;

    async function load() {
      const request = ++latest;
      try {
        const res = await api.get<{ data: UnbilledTime }>(
          `/api/projects/${projectId}/time/unbilled`,
        );
        if (request === latest) {
          setLoaded({
            projectId: projectId!,
            minutes: res.data.data.totalMinutes,
          });
        }
      } catch {
        if (request === latest) setLoaded(null);
      }
    }

    load();
    socket.on("time:logged", load);
    socket.on("time:deleted", load);
    return () => {
      latest = -1;
      socket.off("time:logged", load);
      socket.off("time:deleted", load);
    };
  }, [projectId, socket]);

  return loaded && loaded.projectId === projectId ? loaded.minutes : null;
}
