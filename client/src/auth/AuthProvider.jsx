import { useEffect, useState } from 'react';
import { apiRequest, onUnauthorized } from '../api/client.js';
import AuthContext from './AuthContext.js';
import { clearSession, expireSession, readSession, saveSession } from './session.js';

function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  // True from the 401 that ended the session until the next sign-in. Never stored.
  const [hasExpired, setHasExpired] = useState(false);

  useEffect(() => {
    // Only a 401 for the current session or signing out ends it; a 500 never does.
    const removeListener = onUnauthorized((refusedSession) => {
      if (expireSession(refusedSession)) {
        setSession(null);
        setHasExpired(true);
      }
    });
    return removeListener;
  }, []);

  const signIn = async (email, password) => {
    const answer = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    const nextSession = {
      token: answer.token,
      user: { id: answer.user.id, name: answer.user.name, role: answer.user.role },
    };
    saveSession(nextSession);
    setSession(nextSession);
    setHasExpired(false);
    return nextSession.user;
  };

  const signOut = () => {
    clearSession();
    setSession(null);
    setHasExpired(false);
  };

  const value = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    hasExpired,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
