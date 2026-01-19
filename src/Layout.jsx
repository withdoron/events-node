import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Calendar,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  ExternalLink,
  DollarSign,
  TrendingUp,
  Mail,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Layout({ children, currentPageName }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  // Force rebuild to refresh modules

  // Check if user is authenticated
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const authenticated = await base44.auth.isAuthenticated();
        if (authenticated) {
          const currentUser = await base44.auth.me();
          setUser(currentUser);
          setIsAdmin(currentUser?.role === "admin");
        }
      } catch (error) {
        setIsAdmin(false);
        setUser(null);
      }
    };
    checkAuth();
  }, []);

  // Fetch organization for header
  const { data: organizations = [] } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => base44.entities.Organization.list(),
  });
  const organization = organizations[0];

  const handleLogout = () => {
    base44.auth.logout();
  };

  // Get tier for conditional navigation
  const tier = organization?.subscription_tier || 'basic';

  // Admin navigation items (tier-based)
  const baseNavItems = [
    { name: "Dashboard", page: "Dashboard", icon: LayoutDashboard },
    { name: "Events", page: "Events", icon: Calendar },
    { name: "Check-In", page: "CheckIn", icon: UserCheck },
  ];

  const tierNavItems = [];
  
  // Community+ gets Revenue Dashboard
  if (tier === 'community' || tier === 'plus' || tier === 'enterprise') {
    tierNavItems.push({ name: "Revenue", page: "RevenueDashboard", icon: DollarSign });
  }
  
  // Plus+ gets Analytics and Email Campaigns
  if (tier === 'plus' || tier === 'enterprise') {
    tierNavItems.push({ name: "Analytics", page: "Analytics", icon: TrendingUp });
    tierNavItems.push({ name: "Campaigns", page: "EmailCampaigns", icon: Mail });
  }

  const adminNavItems = [
    ...baseNavItems,
    ...tierNavItems,
    { name: "Settings", page: "Settings", icon: Settings },
  ];

  // Public navigation items
  const publicNavItems = [
    { name: "Home", page: "Home", icon: Home },
  ];

  const navItems = isAdmin ? adminNavItems : publicNavItems;

  const isActivePage = (pageName) => {
    return currentPageName === pageName;
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Name */}
            <Link
              to={createPageUrl(isAdmin ? "Dashboard" : "Home")}
              className="flex items-center gap-3"
            >
              {organization?.logo_url ? (
                <img
                  src={organization.logo_url}
                  alt={organization?.name}
                  className="h-9 w-9 rounded-lg object-cover"
                />
              ) : (
                <div className="h-9 w-9 rounded-lg bg-amber-500 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-black" />
                </div>
              )}
              <span className="font-bold text-slate-100 text-lg hidden sm:block">
                {organization?.name || "Event Spoke"}
              </span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                    isActivePage(item.page)
                      ? "bg-amber-500/10 text-amber-500"
                      : "text-slate-300 hover:text-amber-500 hover:bg-slate-800"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}

              {isAdmin && (
                <>
                  <div className="w-px h-6 bg-slate-700 mx-2" />
                  <Button
                    variant="ghost"
                    onClick={handleLogout}
                    className="text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </>
              )}

              {!isAdmin && (
                <>
                  <div className="w-px h-6 bg-slate-700 mx-2" />
                  <Button
                    variant="ghost"
                    onClick={() => base44.auth.redirectToLogin()}
                    className="text-slate-400 hover:text-amber-500 hover:bg-slate-800"
                  >
                    Admin Login
                  </Button>
                </>
              )}
            </nav>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-400 hover:text-slate-100"
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-900">
            <nav className="px-4 py-4 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                    isActivePage(item.page)
                      ? "bg-amber-500/10 text-amber-500"
                      : "text-slate-300 hover:text-amber-500 hover:bg-slate-800"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              ))}

              <div className="pt-4 border-t border-slate-800">
                {isAdmin ? (
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                    Logout
                  </button>
                ) : (
                  <button
                    onClick={() => base44.auth.redirectToLogin()}
                    className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium text-slate-400 hover:text-amber-500 hover:bg-slate-800 transition-colors"
                  >
                    Admin Login
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main>{children}</main>
    </div>
  );
}