import React from 'react';
import { WifiOff } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function Offline() {
  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="bg-[#131313] border border-[#2A2A2A] p-8 rounded-full mb-8 shadow-xl relative">
        <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-16 h-16 grayscale opacity-40" />
        <div className="absolute top-1 right-1 bg-black p-1.5 rounded-full border border-[#2A2A2A]">
           <WifiOff size={20} className="text-red-500" />
        </div>
      </div>
      <h1 className="text-3xl font-sans font-bold text-white mb-3 tracking-tight">
        Connection Lost
      </h1>
      <p className="text-zinc-400 max-w-sm mx-auto mb-8 text-sm leading-relaxed">
        It seems you've lost your internet connection. Some local features may still work, but live synchronization is currently paused.
      </p>
      <Button 
        onClick={() => window.location.reload()} 
        variant="primary"
        className="px-8"
      >
        Retry Connection
      </Button>
    </div>
  );
}
