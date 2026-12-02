import { createContext } from 'react';

// The one global state of the app: the signed-in user and the token.
// AuthProvider fills it; components read it through useAuth.
const AuthContext = createContext(null);

export default AuthContext;
