// Keeps the sign-in answer ({ token, user }) in localStorage so a reload keeps the session.
// The user and the role come only from POST /api/auth/login.

const STORAGE_KEY = 'gradstudio.session';
const ROLES = ['customer', 'admin', 'staff', 'superadmin'];

function isValidSession(session) {
  return Boolean(
    session
      && typeof session.token === 'string'
      && session.token !== ''
      && session.user
      && typeof session.user.id === 'string'
      && typeof session.user.name === 'string'
      && ROLES.includes(session.user.role),
  );
}

export function readSession() {
  try {
    const session = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return isValidSession(session) ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage may be full or blocked; the session still lives in memory.
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
