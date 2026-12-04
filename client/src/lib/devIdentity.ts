/**
 * DEVELOPMENT-ONLY IDENTITY HELPER
 *
 * Authentication is not yet implemented in Vinxa. This helper generates an
 * ephemeral per-browser-tab identity for Socket.IO handshake testing and MUST
 * be replaced with real user authentication (e.g. JWT / session) before
 * production deployment.
 */
const DEV_ID_KEY = "vinxa_dev_socket_user_id";
const DEV_TOKEN_KEY = "vinxa_dev_socket_token";

export interface DevSocketIdentity {
  userId: string;
  authToken: string;
}

export function getDevSocketIdentity(): DevSocketIdentity {
  if (typeof window === "undefined") {
    return { userId: "dev-ssr", authToken: "dev-token-ssr" };
  }

  let userId = window.sessionStorage.getItem(DEV_ID_KEY);
  let authToken = window.sessionStorage.getItem(DEV_TOKEN_KEY);

  if (!userId) {
    userId = `dev-user-${crypto.randomUUID().slice(0, 8)}`;
    window.sessionStorage.setItem(DEV_ID_KEY, userId);
  }
  if (!authToken) {
    authToken = `dev-session-${crypto.randomUUID()}`;
    window.sessionStorage.setItem(DEV_TOKEN_KEY, authToken);
  }

  return { userId, authToken };
}
