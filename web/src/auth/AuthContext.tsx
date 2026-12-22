import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { trackEvent } from "../analytics/pendo";
import { authApi, type Account, type User } from "../api/auth";
import { clearSession, readSession, saveSession } from "./session";

interface AuthState {
  user: User | null;
  account: Account | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Replaces the signed-in user's details, after they edit their profile. */
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Holds the signed-in user and their account (company), and signs in and out against the Tripwise API. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readSession);

  // Identify the signed-in user and their account in Novus: after sign-in, when a stored
  // session is restored on reload, and when the user edits their profile.
  const sessionUser = session?.user;
  const sessionAccount = session?.account;
  useEffect(() => {
    if (!sessionUser || !sessionAccount) return;
    pendo.identify({
      visitor: {
        id: sessionUser.id,
        email: sessionUser.email,
        full_name: sessionUser.name,
        role: sessionUser.role,
        accountId: sessionUser.accountId,
      },
      account: {
        id: sessionAccount.id,
        name: sessionAccount.name,
        plan: sessionAccount.plan,
      },
    });
  }, [sessionUser, sessionAccount]);

  const signIn = useCallback(async (email: string, password: string) => {
    const signedIn = await authApi.signIn(email, password);
    saveSession(signedIn);
    setSession(signedIn);
    // The API accepted the credentials and the session is saved.
    trackEvent("Signed in", {
      user_role: signedIn.user.role,
      account_plan: signedIn.account.plan,
    });
  }, []);

  const signOut = useCallback(async () => {
    const ending = readSession();
    let endedWithApi = false;
    try {
      await authApi.signOut();
      endedWithApi = true;
    } finally {
      clearSession();
      setSession(null);
      // The API ended the session and it is cleared from the browser. Sent before the Novus
      // session is cleared, so the event is attributed to the visitor who signed out.
      if (endedWithApi) {
        trackEvent("Signed out", {
          user_role: ending?.user.role ?? "unknown",
          account_plan: ending?.account.plan ?? "unknown",
        });
      }
      // Start a fresh anonymous Novus visitor, so the next user isn't tracked as this one.
      pendo.clearSession();
    }
  }, []);

  const updateUser = useCallback((user: User) => {
    setSession((current) => {
      if (!current) return current;
      const updated = { ...current, user };
      saveSession(updated);
      return updated;
    });
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user: session?.user ?? null,
      account: session?.account ?? null,
      signIn,
      signOut,
      updateUser,
    }),
    [session, signIn, signOut, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return auth;
}
