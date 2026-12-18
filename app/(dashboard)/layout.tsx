import OrgSidebar from "./_components/org-sidebar";
import MobileNav from "./_components/mobile-nav";
import AuthContent from "./_components/auth-content";
import ConnectionBanner from "./_components/connection-banner";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout = ({
  children
}: DashboardLayoutProps) => {
  return (
    <main className="h-full">
      <div className="flex h-full">
          <OrgSidebar />
          {/* min-w-0 keeps wide content (tables) scrolling inside its own box, not the page.
              Below lg, the bottom padding leaves room for the fixed MobileNav (h-16). */}
          <div className="flex h-full min-w-0 flex-1 flex-col pb-16 lg:pb-0">
            <ConnectionBanner />
            <div className="min-h-0 flex-1">
              <AuthContent>{children}</AuthContent>
            </div>
          </div>
        </div>
        <MobileNav />
    </main>
   );
}

export default DashboardLayout;