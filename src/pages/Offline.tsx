import React from 'react';
import { WifiOff } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function Offline() {
  return (
    <div className="fixed inset-0 z-[200] bg-slate-950 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="bg-slate-900/50 p-6 rounded-full mb-8 shadow-lg border border-slate-800 relative">
        <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-16 h-16 grayscale opacity-50" />
        <div className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 bg-slate-950 p-1 rounded-full">
           <WifiOff size={24} className="text-danger" />
        </div>
      </div>
      <h1 className="text-3xl font-display font-bold text-white mb-4 tracking-wide uppercase">
        You're Offline
      </h1>
      <p className="text-slate-400 max-w-md mx-auto mb-8 text-lg">
        It seems you've lost your internet connection. Some features may be unavailable until you reconnect.
      </p>
      <Button 
        onClick={() => window.location.reload()} 
        className="bg-brand-500 hover:bg-brand-400 text-black px-8 py-6 text-lg font-medium rounded-full"
      >
        Try Again
      </Button>
    </div>
  );
}
