import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "../lib/auth-context";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    ...(user ? [{ href: "/messages", label: "Messages" }] : []),
    { href: "/listings/new", label: "Add Property" },
  ];

  if (user?.isAdmin) {
    navLinks.push({ href: "/admin", label: "Admin" });
  }

  return (
    <>
      <nav className="bg-white border-b border-light-200 shadow-soft sticky top-0 z-50">
        <div className="container">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/">
              <div className="flex items-center space-x-2 cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">H</span>
                </div>
                <span className="font-display font-semibold text-xl text-dark-800">
                  Hawassa<span className="text-primary-600">Homes</span>
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-6">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  <span className={`text-sm font-medium transition-colors cursor-pointer ${
                    location === link.href 
                      ? 'text-primary-600' 
                      : 'text-dark-600 hover:text-primary-600'
                  }`}>
                    {link.label}
                  </span>
                </Link>
              ))}
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-2 md:space-x-4">
              {user && <NotificationBell />}
              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center space-x-2 focus:outline-none"
                  >
                    <div className="w-9 h-9 bg-gradient-to-br from-accent-400 to-accent-500 rounded-full flex items-center justify-center text-white font-semibold">
                      {user.email?.[0].toUpperCase() || 'U'}
                    </div>
                  </button>

                  {/* Dropdown Menu */}
                  {userMenuOpen && (
                    <>
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setUserMenuOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-elevated border border-light-200 py-2 z-50">
                        <div className="px-4 py-3 border-b border-light-200">
                          <p className="text-sm font-medium text-dark-800 truncate">
                            {user.email}
                          </p>
                          {user.isAdmin && (
                            <span className="badge badge-success text-xs mt-1">
                              Admin
                            </span>
                          )}
                        </div>
                        
                        <Link href="/profile">
                          <div className="px-4 py-2 hover:bg-light-100 cursor-pointer transition-colors">
                            <span className="text-sm text-dark-700">Profile &amp; dashboard</span>
                          </div>
                        </Link>

                        <Link href="/notifications">
                          <div className="px-4 py-2 hover:bg-light-100 cursor-pointer transition-colors">
                            <span className="text-sm text-dark-700">Notifications</span>
                          </div>
                        </Link>
                        
                        <Link href="/my-listings">
                          <div className="px-4 py-2 hover:bg-light-100 cursor-pointer transition-colors">
                            <span className="text-sm text-dark-700">Manage Listings</span>
                          </div>
                        </Link>
                        
                        {user.isAdmin && (
                          <Link href="/admin">
                            <div className="px-4 py-2 hover:bg-light-100 cursor-pointer transition-colors">
                              <span className="text-sm text-dark-700">Admin Dashboard</span>
                            </div>
                          </Link>
                        )}
                        
                        <div className="border-t border-light-200 mt-2 pt-2">
                          <button
                            onClick={logout}
                            className="w-full text-left px-4 py-2 hover:bg-error/5 cursor-pointer transition-colors"
                          >
                            <span className="text-sm text-error">Sign Out</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center space-x-3">
                  <Link href="/login">
                    <button className="btn-outline py-2 px-4 text-sm">Sign In</button>
                  </Link>
                  <Link href="/register">
                    <button className="btn-primary py-2 px-4 text-sm">Get Started</button>
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 rounded-lg hover:bg-light-100 transition-colors"
              >
                <svg className="w-6 h-6 text-dark-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 z-50 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 w-64 bg-white shadow-elevated z-50 transform transition-transform">
            <div className="p-4">
              <div className="flex justify-between items-center mb-6">
                <span className="font-display font-semibold text-lg">Menu</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg hover:bg-light-100"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-1">
                {navLinks.map((link) => (
                  <Link key={link.href} href={link.href}>
                    <div 
                      className="px-4 py-3 rounded-lg hover:bg-light-100 transition-colors cursor-pointer"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <span className="text-dark-700">{link.label}</span>
                    </div>
                  </Link>
                ))}
                
                {!user && (
                  <>
                    <Link href="/login">
                      <div 
                        className="px-4 py-3 rounded-lg hover:bg-light-100 transition-colors cursor-pointer"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <span className="text-dark-700">Sign In</span>
                      </div>
                    </Link>
                    <Link href="/register">
                      <div 
                        className="px-4 py-3 rounded-lg bg-primary-500 text-white text-center hover:bg-primary-600 transition-colors cursor-pointer"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <span>Get Started</span>
                      </div>
                    </Link>
                  </>
                )}
                {user && (
                  <Link href="/messages">
                    <span className="text-sm font-medium transition-colors cursor-pointer hover:text-primary-600">
                      Messages
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}