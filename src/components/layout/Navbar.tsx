import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, PlusSquare, Calendar, Menu, X } from 'lucide-react';
import { useAuth } from '@/src/lib/AuthContext';
import { cn } from '@/src/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const links = [
    { to: '/', label: 'Discover', icon: Compass },
    { to: '/calendar', label: 'Calendar', icon: Calendar },
    { to: '/my-events', label: 'My Events', icon: Home },
    { to: '/create-event', label: 'Create', icon: PlusSquare },
  ];

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center bg-[#050505]/90 backdrop-blur-md px-4 py-3 sm:px-8 border-b border-[#2A2A2A] w-full justify-between shadow-lg">
        <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0 hover:opacity-80 transition-opacity">
          <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-8 h-8 md:w-10 md:h-10 drop-shadow-[0_0_8px_rgba(201,255,0,0.6)]" />
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bebas text-transparent bg-clip-text bg-gradient-to-r from-brand-500 to-white tracking-widest drop-shadow-[0_0_5px_rgba(201,255,0,0.5)] m-0">NOMAD</h1>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex flex-1 items-center justify-center space-x-2 lg:space-x-4 xl:space-x-6">
          {links.map(link => {
            const active = location.pathname === link.to;
            return (
              <Link key={link.to} to={link.to} className={cn("flex items-center space-x-2 px-3 lg:px-4 py-2 rounded-full text-sm font-sans font-medium transition-all cursor-pointer active:scale-95", active ? "bg-[#c9ff00]/10 text-[#c9ff00]" : "text-zinc-400 hover:bg-white/5 hover:text-white")}>
                <link.icon size={16} className={active ? "text-[#c9ff00]" : "text-zinc-400"} />
                <span>{link.label}</span>
              </Link>
            )
          })}
        </div>
        
        {/* Mobile Menu Toggle & Profile */}
        <div className="flex items-center shrink-0 ml-auto gap-4">
          <Link to="/profile" className="hidden md:flex items-center group relative cursor-pointer hover:scale-105 active:scale-95 transition-all">
            <div className="absolute inset-0 bg-brand-500 blur-sm rounded-full opacity-0 group-hover:opacity-50 transition-opacity"></div>
            <img src={user.avatarUrl} alt={user.name} className="w-10 h-10 rounded-full border-2 border-brand-500 shadow-sm object-cover relative z-10 grayscale group-hover:grayscale-0 transition-all font-sans bg-white" />
          </Link>
          
          <button 
            type="button" 
            className="md:hidden text-white flex items-center justify-center" 
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={28} />
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex flex-col"
          >
            <div className="p-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                 <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-8 h-8" />
                 <h1 className="text-2xl font-bebas text-transparent bg-clip-text bg-gradient-to-r from-brand-500 to-white tracking-widest m-0">NOMAD</h1>
              </div>
              <button className="text-white p-2" onClick={() => setMobileMenuOpen(false)}>
                <X size={28} />
              </button>
            </div>
            
            <div className="flex-1 flex flex-col p-6 gap-2 mt-4 space-y-4">
              {links.map(link => {
                const active = location.pathname === link.to;
                return (
                  <Link 
                    key={link.to} 
                    to={link.to} 
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center space-x-4 p-4 rounded-xl text-base font-sans font-medium transition-all", 
                      active ? "bg-[#c9ff00] text-black shadow-sm font-semibold" : "bg-[#131313] text-zinc-300 border border-[#2A2A2A] hover:bg-[#1A1A1A]"
                    )}
                  >
                    <link.icon size={20} className={active ? "text-black" : "text-zinc-400"} />
                    <span>{link.label}</span>
                  </Link>
                )
              })}
              
              <Link 
                to="/profile" 
                onClick={() => setMobileMenuOpen(false)}
                className="mt-8 flex items-center space-x-4 p-4 rounded-xl text-base font-sans font-medium bg-[#131313] text-zinc-300 border border-[#2A2A2A]"
              >
                <img src={user.avatarUrl} alt={user.name} className="w-10 h-10 rounded-full border border-slate-700 object-cover" />
                <span>My Profile</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
