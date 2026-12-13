import OrgSidebar from "./_components/org-sidebar";
import MobileNav from "./_components/mobile-nav";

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
          <div className="h-full min-w-0 flex-1 pb-16 lg:pb-0">
            {children}
          </div>
        </div>
        <MobileNav />
    </main>
   );
}

export default DashboardLayout;