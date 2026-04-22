import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "../lib/auth-context";
import { apiFetch } from "../lib/api";

// Admin Components
import DashboardOverview from "../components/admin/DashboardOverview";
import UserManagement from "../components/admin/UserManagement";
import ListingManagement from "../components/admin/ListingManagement";
import ComplaintManagement from "../components/admin/ComplaintManagement";
import PaymentManagement from "../components/admin/PaymentManagement";
import ReviewManagement from "../components/admin/ReviewManagement";
import BotInteractions from "../components/admin/BotInteractions";

export default function AdminPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.isAdmin) {
      setLocation("/");
      return;
    }
    setLoading(false);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-light-100 flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "users", label: "Users", icon: "👥" },
    { id: "listings", label: "Listings", icon: "🏠" },
    { id: "complaints", label: "Complaints", icon: "⚠️" },
    { id: "payments", label: "Payments", icon: "💰" },
    { id: "reviews", label: "Reviews", icon: "⭐" },
    { id: "bot", label: "Bot Interactions", icon: "🤖" },
  ];

  return (
    <div className="min-h-screen bg-light-100">
      {/* Admin Header */}
      <div className="bg-white border-b border-light-200 shadow-soft">
        <div className="container py-6">
          <h1 className="text-3xl font-display font-bold text-dark-800">
            Admin Dashboard
          </h1>
          <p className="text-dark-600 mt-1">
            Manage users, listings, and monitor platform activity
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-light-200 bg-white">
        <div className="container">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium text-sm transition-all border-b-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? "border-primary-500 text-primary-600"
                    : "border-transparent text-dark-500 hover:text-dark-700"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="container py-8">
        {activeTab === "dashboard" && <DashboardOverview />}
        {activeTab === "users" && <UserManagement />}
        {activeTab === "listings" && <ListingManagement />}
        {activeTab === "complaints" && <ComplaintManagement />}
        {activeTab === "payments" && <PaymentManagement />}
        {activeTab === "reviews" && <ReviewManagement />}
        {activeTab === "bot" && <BotInteractions />}
      </div>
    </div>
  );
}