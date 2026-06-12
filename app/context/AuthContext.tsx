"use client";

import React, {
  useState,
  useEffect,
  useContext,
  createContext,
  ReactNode,
} from "react";
import {
  onAuthStateChanged,
  getAuth,
  User,
  IdTokenResult,
} from "firebase/auth";
import { app } from "@/lib/firebase.browser";
import { LoadingScreen } from "@/components/common/loading-component";

// Initialize Firebase Auth only if app is configured
const auth = app ? getAuth(app) : null;

// Define the context type
interface AuthContextType {
  user: User | null;
  role: "user" | "driver" | "admin" | "franchising" | "police" | "police_head" | "cttmo" | "operator" | null;
}

// Create AuthContext with proper type
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Custom hook to use the AuthContext
export const useAuthContext = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error(
      "useAuthContext must be used within an AuthContextProvider"
    );
  }
  return context;
};

// Props type for provider
interface AuthContextProviderProps {
  children: ReactNode;
}

// AuthContextProvider component
export const AuthContextProvider: React.FC<AuthContextProviderProps> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<
    "user" | "driver" | "admin" | "franchising" | "police" | "police_head" | "cttmo" | "operator" | null
  >(null);

  useEffect(() => {
    // If Firebase is not configured, skip auth loading
    if (!auth) {
      console.warn("Firebase Auth not configured - skipping auth check");
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const tokenResult = await currentUser.getIdTokenResult(false);
          const userRole = tokenResult.claims.role as
            | "admin"
            | "driver"
            | "user"
            | "franchising"
            | "police"
            | "police_head"
            | "cttmo"
            | "operator"
            | undefined;
          setRole(userRole ?? "user");
        } catch {
          setRole("user");
        }
      }

      setLoading(false);
    }, (error) => {
      console.error("Auth state change error:", error);
      setLoading(false);
    });

    // Timeout fallback: if Firebase doesn't respond in 5 seconds, stop loading
    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 5000);

    return () => {
      unsubscribe();
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, role }}>
      {loading ? (
        <div className="flex flex-col items-center py-10 font-bold text-5xl">
          <LoadingScreen />
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};
