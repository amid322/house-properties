import { Link, useLocation } from "wouter";

export default function FloatingAIChat() {
  const [location] = useLocation();
  
  // Don't show on bot page
  if (location === "/bot") return null;

  return (
    <Link href="/bot">
      <div className="fixed bottom-6 right-6 z-40 cursor-pointer group animate-float">
        <div className="relative">
          {/* Pulse effect */}
          <div className="absolute inset-0 bg-energy-400 rounded-full animate-ping opacity-20" />
          
          {/* Button */}
          <div className="relative bg-gradient-to-br from-energy-400 to-energy-500 hover:from-energy-500 hover:to-energy-600 text-white rounded-full shadow-vibrant hover:shadow-glow transition-all duration-300 hover:scale-110">
            <div className="flex items-center gap-2 px-5 py-3">
              <span className="text-2xl">🤖</span>
              <span className="font-semibold hidden sm:inline">AI Assistant</span>
            </div>
          </div>
          
          {/* Tooltip on hover */}
          <div className="absolute bottom-full right-0 mb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <div className="bg-dark-800 text-white text-sm px-3 py-1.5 rounded-lg whitespace-nowrap">
              Ask me about properties!
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}