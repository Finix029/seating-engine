// Firebase Authentication Context
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser
} from 'firebase/auth';
import { auth } from '@/integrations/firebase/config';
import { getUserByEmail, addUser, getStudentByRollNumber } from '@/integrations/firebase/collections';

export type UserRole = 'admin' | 'student' | 'invigilator' | 'management';

export interface AuthUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  studentId?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signInAsStudent: (rollNumber: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const STUDENT_SESSION_KEY = 'seatwise.student.session';

  const readStudentSession = (): AuthUser | null => {
    try {
      const raw = localStorage.getItem(STUDENT_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.studentId || !parsed?.rollNumber) return null;
      return {
        uid: String(parsed.uid || `student:${parsed.studentId}`),
        email: String(parsed.email || ''),
        name: String(parsed.name || ''),
        role: 'student',
        studentId: String(parsed.studentId),
      };
    } catch {
      return null;
    }
  };

  const writeStudentSession = (data: { studentId: string; rollNumber: string; name: string }) => {
    const session: AuthUser = {
      uid: `student:${data.studentId}`,
      email: '',
      name: data.name,
      role: 'student',
      studentId: data.studentId,
    };
    localStorage.setItem(
      STUDENT_SESSION_KEY,
      JSON.stringify({ ...session, rollNumber: data.rollNumber })
    );
    return session;
  };

  const clearStudentSession = () => {
    try {
      localStorage.removeItem(STUDENT_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      
      if (fbUser && fbUser.email) {
        // Fetch user data from Firestore
        try {
          const userData = await getUserByEmail(fbUser.email);
          if (userData) {
            setUser({
              uid: fbUser.uid,
              email: fbUser.email,
              name: userData.name,
              role: userData.role,
              studentId: userData.studentId,
            });
          } else {
            // User exists in Auth but not in Firestore - create default entry
            setUser({
              uid: fbUser.uid,
              email: fbUser.email,
              name: fbUser.email.split('@')[0],
              role: 'admin', // Default role
            });
          }
        } catch (err) {
          console.error('Error fetching user data:', err);
          setUser(null);
        }
      } else {
        // No Firebase user; fall back to student local session if present.
        const studentSession = readStudentSession();
        setUser(studentSession);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sign in with email/password (for admin, invigilator, management)
  const signIn = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      const message = getErrorMessage(err.code);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  // Sign in as student using roll number ONLY (no Firebase Auth)
  const signInAsStudent = async (rollNumber: string) => {
    setError(null);
    setLoading(true);
    try {
      const normalizedRoll = String(rollNumber).trim().toUpperCase();
      if (!normalizedRoll) {
        throw new Error('Please enter your roll number.');
      }

      // Ensure we are not logged in as an admin/staff Firebase user.
      if (auth.currentUser) {
        await signOut(auth);
      }

      // Find student by roll number
      const student = await getStudentByRollNumber(normalizedRoll);
      if (!student) {
        throw new Error('Student not found. Please check your roll number.');
      }

      // Roll number is effectively the student's credential in this mode.
      // We store a lightweight local session so ProtectedRoute works.
      const sessionUser = writeStudentSession({
        studentId: String(student.id),
        rollNumber: normalizedRoll,
        name: String(student.name || normalizedRoll),
      });
      setFirebaseUser(null);
      setUser(sessionUser);
    } catch (err: any) {
      const message = err.message || getErrorMessage(err.code);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  // Sign up new user (admin only operation)
  const signUp = async (email: string, password: string, name: string, role: UserRole) => {
    setError(null);
    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Create user document in Firestore
      await addUser({
        email,
        name,
        role,
      });
    } catch (err: any) {
      const message = getErrorMessage(err.code);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  // Sign out
  const logout = async () => {
    setError(null);
    try {
      clearStudentSession();
      if (auth.currentUser) {
        await signOut(auth);
      }
      setUser(null);
      setFirebaseUser(null);
    } catch (err: any) {
      setError('Failed to sign out');
      throw err;
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider value={{
      user,
      firebaseUser,
      loading,
      error,
      signIn,
      signInAsStudent,
      signUp,
      logout,
      clearError,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Helper to convert Firebase error codes to user-friendly messages
function getErrorMessage(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered.';
    case 'auth/invalid-email':
      return 'Invalid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';
    default:
      return 'An error occurred. Please try again.';
  }
}
