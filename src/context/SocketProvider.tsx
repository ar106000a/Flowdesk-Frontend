import { useCallback, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import socket from "../lib/socket";
import { SocketContext } from "./SocketContext";

// ─── Provider ─────────────────────────────────────────────────────────────────
interface SocketProviderProps {
  children: ReactNode;
  // isAuthenticated comes from AuthContext
  // We only connect the socket once the user has a valid token
  isAuthenticated: boolean;
}

export function SocketProvider({
  children,
  isAuthenticated,
}: SocketProviderProps) {
  useEffect(() => {
    if (isAuthenticated) {
      // Connect the socket when the user logs in
      socket.connect();
    } else {
      // Disconnect when they log out — don't leave orphaned connections
      socket.disconnect();
    }

    // Cleanup: disconnect if this component unmounts (shouldn't happen often
    // since SocketProvider wraps the whole app, but good practice)
    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated]);

  // Rooms are forgotten by the server whenever the connection drops, so keep
  // our own list and join again on every connect. This also covers opening a
  // project before the first connection is ready.
  const projects = useRef(new Set<string>());

  useEffect(() => {
    const rejoin = () =>
      projects.current.forEach((id) => socket.emit("join_project", id));
    socket.on("connect", rejoin);
    return () => {
      socket.off("connect", rejoin);
    };
  }, []);

  const joinProject = useCallback((projectId: string) => {
    projects.current.add(projectId);
    if (socket.connected) socket.emit("join_project", projectId);
  }, []);

  const leaveProject = useCallback((projectId: string) => {
    projects.current.delete(projectId);
    if (socket.connected) socket.emit("leave_project", projectId);
  }, []);

  return (
    <SocketContext.Provider value={{ socket, joinProject, leaveProject }}>
      {children}
    </SocketContext.Provider>
  );
}
