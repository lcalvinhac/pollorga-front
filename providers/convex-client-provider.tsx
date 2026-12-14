"use client"

import { ClerkProvider, useAuth } from "@clerk/nextjs"
import { frFR } from "@clerk/localizations";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";

interface ConvexClientProviderProps {
  children: React.ReactNode;
}

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL!
const convex = new ConvexReactClient(convexUrl)

export const ConvexClientProvider = ({
  children
}: ConvexClientProviderProps) => {
  return (
    <ClerkProvider localization={frFR} signInUrl="/sign-in" signUpUrl="/sign-up">
      <ConvexProviderWithClerk useAuth={useAuth} client={convex}>
        {/* Auth gating lives in the dashboard layout (AuthContent), so the app shell renders while auth loads. */}
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  )
}