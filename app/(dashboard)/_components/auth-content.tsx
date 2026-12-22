"use client";

import { AuthLoading, Authenticated } from "convex/react";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

interface AuthContentProps {
  children: React.ReactNode;
}

/**
 * Gates the page content on Convex auth, so the sidebar and the bottom bar
 * (which need no Convex data) render while auth loads.
 * While loading, shows the shape of a page (header, then blocks) in the same
 * container as the pages, so the header does not move when the content arrives.
 */
const AuthContent = ({ children }: AuthContentProps) => {
  return (
    <>
      <Authenticated>{children}</Authenticated>
      <AuthLoading>
        <PageContainer>
          <div role="status" aria-live="polite" className="sr-only">
            Chargement…
          </div>
          {/* Same sizes as PageHeader: h1 text-2xl (32 px line), description text-sm (20 px line). */}
          <div aria-hidden="true" className="flex flex-col gap-1">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-5 w-72 max-w-full" />
          </div>
          <div aria-hidden="true" className="flex flex-col gap-6">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        </PageContainer>
      </AuthLoading>
    </>
  );
};

export default AuthContent;
