import { useEffect, useState } from 'react';
import { apiRequest, onUnauthorized } from '../api/client.js';
import AuthContext from './AuthContext.js';
import { clearSession, readSession, saveSession } from './session.js';

function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  useEffect(() => {
    // Only a 401 (outside sign-in) or signing out ends the session; a 500 never does.
    const removeListener = onUnauthorized(() => {
      clearSession();
      setSession(null);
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
    return nextSession.user;
  };

  const signOut = () => {
    clearSession();
    setSession(null);
  };

  const value = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
