"use client";

import { LogOut, Menu, X, AlertCircle, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import authService from "@/lib/services/AuthService";
import { handleLogout } from "@/lib/auth/logout";
import { APP_NAME } from "@/constant";
import { useSOSAlertContext } from "@/app/context/SOSAlertContext";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isPoliceHead, setIsPoliceHead] = useState(false);
  const [isLoadingRole, setIsLoadingRole] = useState(true);
  const pathname = usePathname();
  const { hasNewAlert } = useSOSAlertContext();

  useEffect(() => {
    // Check if current user is police head
    fetch("/api/police/current-user")
      .then((res) => res.json())
      .then((data) => {
        setIsPoliceHead(data.isPoliceHead || false);
        setIsLoadingRole(false);
      })
      .catch(() => {
        setIsPoliceHead(false);
        setIsLoadingRole(false);
      });
  }, []);

  const baseLinks: { label: string; href: string; isSOS?: boolean }[] = [
    { label: "Home", href: "/police" },
    { label: "SOS Alerts", href: "/police/sos-alerts", isSOS: true },
    { label: "Map", href: "/police/map" },
  ];

  const policeHeadLinks: { label: string; href: string; isSOS?: boolean }[] = isPoliceHead
    ? [{ label: "Add Officer", href: "/police/add-officer" }]
    : [];

  const navigationLinks = [
    ...baseLinks,
    ...policeHeadLinks,
    { label: "Settings", href: "/police/settings" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e3a8a] group-hover:bg-[#1e3a8a]/90 transition-colors">
              <Car className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{APP_NAME}</h1>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navigationLinks.map((link) => {
              const isBasePath = link.href.split("/").filter(Boolean).length === 1;
              const isActive = isBasePath ? pathname === link.href : (pathname === link.href || pathname.startsWith(link.href + "/"));
              const sosAlert = link.isSOS && hasNewAlert;
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant="ghost"
                    className={`text-sm font-medium rounded-xl transition-colors px-3 py-2 ${
                      sosAlert ? "animate-pulse bg-red-100 text-red-700 font-bold" : isActive ? "bg-[#EDEEF9] text-[#6B46C1] font-semibold" : "text-slate-600 hover:text-[#6B46C1] hover:bg-[#EDEEF9]"
                    }`}
                  >
                    {link.isSOS && hasNewAlert && <AlertCircle className="h-4 w-4 mr-1" />}
                    {link.label}
                  </Button>
                </Link>
              );
            })}
            {/* Logout Button */}
            <Button
              variant="outline"
              className="ml-2 flex items-center gap-2 border-slate-200 rounded-xl"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </nav>

          {/* Mobile Menu Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden p-2 rounded-xl hover:bg-slate-100 text-slate-600"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>

        {/* Mobile Navigation Menu */}
        {isMenuOpen && (
          <nav className="lg:hidden mt-4 flex flex-col gap-2 pb-2">
            {navigationLinks.map((link) => {
              const isBasePath = link.href.split("/").filter(Boolean).length === 1;
              const isActive = isBasePath ? pathname === link.href : (pathname === link.href || pathname.startsWith(link.href + "/"));
              const sosAlert = link.isSOS && hasNewAlert;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Button
                    variant="ghost"
                    className={`w-full justify-start rounded-xl py-2.5 ${
                      sosAlert ? "animate-pulse bg-red-100 text-red-700 font-bold" : isActive ? "bg-[#EDEEF9] text-[#6B46C1] font-semibold" : "text-slate-600 hover:text-[#6B46C1] hover:bg-[#EDEEF9]"
                    }`}
                  >
                    {link.isSOS && hasNewAlert && <AlertCircle className="h-4 w-4 mr-2" />}
                    {link.label}
                  </Button>
                </Link>
              );
            })}
            {/* Mobile Logout */}
            <Button
              variant="outline"
              className="w-full justify-start mt-2 flex items-center gap-2 border-slate-200 rounded-xl"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
}
