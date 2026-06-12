// ClientLayout.tsx
"use client";

import { AuthContextProvider } from "@/app/context/AuthContext";
import { SOSAlertContextProvider } from "@/app/context/SOSAlertContext";
import { ToastContainer, Slide } from "react-toastify";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { useEffect } from "react";

export const ClientLayout = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    // Override console.error to suppress Firebase permission errors
    const originalConsoleError = console.error;
    console.error = function(...args) {
      const errorStr = JSON.stringify(args);
      if (errorStr.includes('Missing or insufficient permissions')) {
        return; // Suppress this error
      }
      originalConsoleError.apply(console, args);
    };

    return () => {
      // Restore original console.error on cleanup
      console.error = originalConsoleError;
    };
  }, []);

  return (
    <NuqsAdapter>
      <AuthContextProvider>
        <SOSAlertContextProvider>
          {children}
          <ToastContainer transition={Slide} />
        </SOSAlertContextProvider>
      </AuthContextProvider>
    </NuqsAdapter>
  );
}; 
