import { createContext, useContext, useMemo } from 'react';

/**
 * Adaptable authentication context for the Freelancer Dashboard.
 *
 * No standalone auth system is implemented in Phase 1.
 * When integrating into the main BriefReady application, replace the
 * default values below with the main app's shared auth state/token getter.
 */
const FreelancerAuthContext = createContext(null);

export function FreelancerAuthProvider({ children, value }) {
  const defaultValue = useMemo(
    () =>
      value ?? {
        user: null,
        isAuthenticated: false,
        authMode: 'standalone-unconfigured',
        getAccessToken: () => null,
      },
    [value]
  );

  return (
    <FreelancerAuthContext.Provider value={defaultValue}>
      {children}
    </FreelancerAuthContext.Provider>
  );
}

export function useFreelancerAuth() {
  const ctx = useContext(FreelancerAuthContext);
  if (!ctx) {
    throw new Error('useFreelancerAuth must be used within a FreelancerAuthProvider');
  }
  return ctx;
}
