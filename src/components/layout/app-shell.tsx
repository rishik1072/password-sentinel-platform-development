"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Menu, X, ShieldHalf, LogOut, User as UserIcon } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { AuthUnavailableNotice } from "@/components/auth/auth-unavailable-notice";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout, authAvailable, authStatusLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#090909]">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[#2A2A2A] bg-[#090909]/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <ShieldHalf size={20} className="text-[#D4FF3F]" />
          <span className="text-sm font-semibold">Password Sentinel</span>
        </Link>
        <button onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle navigation" className="text-[#F5F5F5]">
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className="mx-auto flex max-w-[1600px]">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-30 w-72 shrink-0 border-r border-[#2A2A2A] bg-[#0c0c0c] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-full flex-col">
            <div className="hidden items-center gap-2.5 border-b border-[#2A2A2A] px-6 py-5 lg:flex">
              <ShieldHalf size={22} className="text-[#D4FF3F]" />
              <div>
                <p className="text-sm font-semibold leading-none">Password Sentinel</p>
                <p className="mt-1 text-[11px] text-[#808080]">Security Intelligence Platform</p>
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4">
              <ul className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                          active
                            ? "bg-[#1C1C1C] text-[#F5F5F5] ring-1 ring-inset ring-[#2A2A2A]"
                            : "text-[#BDBDBD] hover:bg-[#151515] hover:text-[#F5F5F5]",
                        )}
                      >
                        <Icon size={17} className={cn(active ? "text-[#D4FF3F]" : "text-[#808080] group-hover:text-[#D4FF3F]")} />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.requiresAuth && !user && !isLoading && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" title="Sign in required" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="border-t border-[#2A2A2A] p-3">
              {isLoading ? null : user ? (
                <div className="flex items-center gap-2 rounded-lg px-2 py-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C1C1C] text-[#D4FF3F]">
                    <UserIcon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[#F5F5F5]">{user.name}</p>
                    <p className="truncate text-[11px] text-[#808080]">{user.email}</p>
                  </div>
                  <button onClick={handleLogout} aria-label="Sign out" className="text-[#808080] hover:text-[#EF4444]">
                    <LogOut size={16} />
                  </button>
                </div>
              ) : !authStatusLoading && !authAvailable ? (
                <div className="px-1">
                  <AuthUnavailableNotice className="text-xs" />
                </div>
              ) : (
                <div className="space-y-2 px-1">
                  <Link href="/login" className="block">
                    <Button size="sm" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link href="/register" className="block">
                    <Button size="sm" variant="outline" className="w-full">
                      Create account
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-20 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} />
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
