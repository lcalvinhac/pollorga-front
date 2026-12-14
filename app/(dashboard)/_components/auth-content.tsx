"use client";

import { AuthLoading, Authenticated } from "convex/react";
import { LoadingSpinner } from "@/components/auth/loading";

interface AuthContentProps {
  children: React.ReactNode;
}

/**
 * Gates the page content on Convex auth, so the sidebar and the bottom bar
 * (which need no Convex data) render while auth loads.
 */
const AuthContent = ({ children }: AuthContentProps) => {
  return (
    <>
      <Authenticated>{children}</Authenticated>
      <AuthLoading>
        <LoadingSpinner size={48} variant="block" text="Chargement…" />
      </AuthLoading>
    </>
  );
};

export default AuthContent;
