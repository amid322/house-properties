import { useState } from 'react';

export default function TestDesign() {
  const [searchTerm, setSearchTerm] = useState('');
  
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="hero-gradient text-white py-20 px-4">
        <div className="container mx-auto text-center">
          <div className="animate-float mb-6">
            <span className="inline-block bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold mb-4">
              🏠 Hawassa's #1 Property Marketplace
            </span>
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold mb-6 leading-tight">
            Find Your Dream
            <br />
            <span className="text-gradient-hero">Property in Hawassa</span>
          </h1>
          
          <p className="amharic text-xl md:text-2xl text-white/90 mb-8">
            ሀዋሳ ውስጥ ህልምዎን ያግኙ
          </p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-2xl shadow-elevated p-2 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Search by location, price, or type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 px-6 py-4 rounded-xl border-0 focus:ring-4 focus:ring-primary-100 outline-none text-dark-800"
              />
              <button className="btn-primary whitespace-nowrap">
                🔍 Search Properties
              </button>
            </div>
          </div>
          
          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto mt-12">
            <div className="glass rounded-xl p-4">
              <div className="text-2xl font-bold">500+</div>
              <div className="text-sm opacity-90">Properties</div>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-2xl font-bold">1.2k+</div>
              <div className="text-sm opacity-90">Happy Clients</div>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-2xl font-bold">8</div>
              <div className="text-sm opacity-90">Subcities</div>
            </div>
            <div className="glass rounded-xl p-4">
              <div className="text-2xl font-bold">24/7</div>
              <div className="text-sm opacity-90">Support</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Categories Section */}
      <div className="container py-16">
        <div className="text-center mb-12">
          <h2 className="section-title">
            Browse by <span className="text-gradient">Category</span>
          </h2>
          <p className="text-dark-600 text-lg">Find exactly what you're looking for</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Residential Card */}
          <div className="card group cursor-pointer">
            <div className="h-48 bg-gradient-to-br from-primary-400 to-primary-600 rounded-t-2xl flex items-center justify-center text-6xl">
              🏘️
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-display font-bold text-dark-800 mb-2 group-hover:text-primary-600 transition-colors">
                Residential
              </h3>
              <p className="text-dark-600 mb-4">
                Modern apartments, luxury villas, and cozy family homes
              </p>
              <div className="flex items-center justify-between">
                <span className="text-primary-600 font-semibold">250+ listings</span>
                <span className="text-accent-500 group-hover:translate-x-1 transition-transform">
                  Explore →
                </span>
              </div>
            </div>
          </div>
          
          {/* Land Card */}
          <div className="card group cursor-pointer">
            <div className="h-48 bg-gradient-to-br from-accent-400 to-accent-600 rounded-t-2xl flex items-center justify-center text-6xl">
              🌾
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-display font-bold text-dark-800 mb-2 group-hover:text-accent-600 transition-colors">
                Land & Plots
              </h3>
              <p className="text-dark-600 mb-4">
                Investment opportunities and development plots
              </p>
              <div className="flex items-center justify-between">
                <span className="text-accent-600 font-semibold">120+ listings</span>
                <span className="text-accent-500 group-hover:translate-x-1 transition-transform">
                  Explore →
                </span>
              </div>
            </div>
          </div>
          
          {/* Commercial Card */}
          <div className="card group cursor-pointer">
            <div className="h-48 bg-gradient-to-br from-energy-400 to-energy-600 rounded-t-2xl flex items-center justify-center text-6xl">
              🏢
            </div>
            <div className="p-6">
              <h3 className="text-2xl font-display font-bold text-dark-800 mb-2 group-hover:text-energy-600 transition-colors">
                Commercial
              </h3>
              <p className="text-dark-600 mb-4">
                Office spaces, retail shops, and warehouses
              </p>
              <div className="flex items-center justify-between">
                <span className="text-energy-600 font-semibold">80+ listings</span>
                <span className="text-energy-500 group-hover:translate-x-1 transition-transform">
                  Explore →
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Features Section */}
      <div className="bg-light-100 py-16">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="section-title">
              Why Choose <span className="text-gradient">Our Platform</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="stat-card text-center">
              <div className="text-4xl mb-3">✅</div>
              <div className="stat-number">100%</div>
              <div className="stat-label">Verified Listings</div>
            </div>
            <div className="stat-card text-center">
              <div className="text-4xl mb-3">💰</div>
              <div className="stat-number">Best</div>
              <div className="stat-label">Market Prices</div>
            </div>
            <div className="stat-card text-center">
              <div className="text-4xl mb-3">🤖</div>
              <div className="stat-number">AI</div>
              <div className="stat-label">Property Assistant</div>
            </div>
            <div className="stat-card text-center">
              <div className="text-4xl mb-3">🔒</div>
              <div className="stat-number">Secure</div>
              <div className="stat-label">Transactions</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* CTA Section */}
      <div className="bg-gradient-to-r from-accent-500 to-energy-500 text-white py-20">
        <div className="container text-center">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            Ready to Find Your Perfect Property?
          </h2>
          <p className="text-xl mb-8 text-white/90">
            Join thousands of satisfied homeowners and investors
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-white text-accent-600 px-8 py-4 rounded-xl font-semibold hover:shadow-glow transition-all duration-200 hover:scale-105">
              Get Started Now
            </button>
            <button className="border-2 border-white text-white px-8 py-4 rounded-xl font-semibold hover:bg-white/10 transition-all duration-200">
              Contact Agent
            </button>
          </div>
        </div>
      </div>
      
      {/* Badge Examples */}
      <div className="container py-12">
        <div className="flex flex-wrap gap-3 justify-center">
          <span className="badge badge-success">✓ Approved</span>
          <span className="badge badge-warning">⏳ Pending</span>
          <span className="badge badge-error">✗ Rejected</span>
          <span className="badge badge-info">ℹ Available</span>
          <span className="badge badge-primary">🏷 For Sale</span>
          <span className="badge">📋 Draft</span>
        </div>
      </div>
    </div>
  );
}