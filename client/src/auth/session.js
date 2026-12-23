// Keeps the sign-in answer ({ token, user }) in localStorage so a reload keeps the session.
// The user and the role come only from POST /api/auth/login.
// The session in memory is the current one. Each sign-in makes a new object, and that object
// is the session's identity: two sign-ins may be given the same token text.
// Tabs share storage but not objects, so the stored record also holds a random generation, new for
// each sign-in. It is not a secret, gives no rights, and is never shown or sent to the server.
// Records saved before it existed have none, and stay valid.

const STORAGE_KEY = 'gradstudio.session';
const ROLES = ['customer', 'admin', 'staff', 'superadmin'];

// undefined until storage has been read once, null when signed out.
let currentSession;

function isValidSession(session) {
  return Boolean(
    session
      && typeof session.token === 'string'
      && session.token !== ''
      && session.user
      && typeof session.user.id === 'string'
      && typeof session.user.name === 'string'
      && ROLES.includes(session.user.role)
      && (session.generation === undefined || typeof session.generation === 'string'),
  );
}

// getRandomValues, because randomUUID is missing on a plain http address other than localhost.
function createGeneration() {
  return Array.from(window.crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16)).join('-');
}

// Whether two records come from the same sign-in. Without a generation on either, the token decides.
function isSameSignIn(first, second) {
  return first.token === second.token && first.generation === second.generation;
}

function readStoredSession() {
  try {
    const session = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return isValidSession(session) ? session : null;
  } catch {
    return null;
  }
}

/** The current session, or null. Storage is read only the first time, so the identity stays the same. */
export function readSession() {
  if (currentSession === undefined) {
    currentSession = readStoredSession();
  }
  return currentSession;
}

/** Makes the answer of a successful sign-in the current session. */
export function saveSession(session) {
  currentSession = { ...session, generation: createGeneration() };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSession));
  } catch {
    // Storage may be full or blocked; the session still lives in memory.
  }
}

export function clearSession() {
  currentSession = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/**
 * Ends a session the server refused. Returns false, and changes nothing, when it is no longer
 * the current one: it already ended, or a newer sign-in replaced it.
 */
export function expireSession(session) {
  if (!session || session !== currentSession) {
    return false;
  }
  // Another tab may have stored a newer sign-in, which stays. localStorage has no atomic
  // compare-and-remove: a sign-in saved between this read and the removal would still be lost.
  const storedSession = readStoredSession();
  if (storedSession && isSameSignIn(storedSession, session)) {
    clearSession();
  }
  currentSession = null;
  return true;
}
