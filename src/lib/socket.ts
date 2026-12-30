import { io, Socket } from "socket.io-client";
import { authApi, getAccessToken, setAccessToken } from "./api";

// The backend only accepts connections that carry a valid access token.
// `auth` is a function so every reconnect sends the current token.

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

const socket: Socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  auth: (send) => send({ token: getAccessToken() }),
});

// Access tokens last 15 minutes, so a reconnect after that (laptop woke up,
// server restarted) is refused. Get a new token and try once more. Socket.io
// does not retry by itself after a refusal.
let hasRefreshed = false;

socket.on("connect", () => {
  hasRefreshed = false;
});

socket.on("connect_error", async (err) => {
  if (err.message !== "unauthorized" || hasRefreshed) return;
  hasRefreshed = true;
  try {
    const res = await authApi.post("/api/auth/refresh");
    setAccessToken(res.data.accessToken as string);
    socket.connect();
  } catch {
    // Signed out. The next API call sends the user to the login page.
  }
});

// Called from AuthProvider after login/refresh, once the token is set
export function reconnectSocket() {
  if (socket.connected) {
    socket.disconnect();
  }
  socket.connect();
}

if (import.meta.env.DEV) {
  socket.on("connect", () => console.log("[Socket] Connected:", socket.id));
  socket.on("disconnect", (reason) =>
    console.log("[Socket] Disconnected:", reason),
  );
  socket.on("connect_error", (err) =>
    console.error("[Socket] Error:", err.message),
  );
}

export default socket;
