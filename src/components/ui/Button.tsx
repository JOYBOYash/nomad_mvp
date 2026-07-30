import * as React from "react"
import { cn } from "@/src/lib/utils"

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger', 
  size?: 'sm' | 'md' | 'lg' | 'icon',
  fixed?: boolean
}>(
  ({ className, variant = 'primary', size = 'md', fixed = true, ...props }, ref) => {
    const variants = {
      primary: "bg-[#c9ff00] text-black hover:bg-[#b1e500] font-bold shadow-sm transition-all border border-transparent",
      secondary: "bg-[#1A1A1A] text-white border border-[#2A2A2A] hover:bg-[#202020] hover:border-[#3A3A3A] font-medium shadow-sm",
      outline: "border border-[#2A2A2A] bg-transparent text-[#D0D0D0] hover:border-[#c9ff00] hover:text-white hover:bg-[#131313]",
      ghost: "text-[#8A8A8A] hover:text-white hover:bg-white/5",
      danger: "bg-red-950/20 text-red-500 border border-red-500/20 hover:bg-red-900/20 hover:border-red-500/40",
    }
    const sizes = { 
      sm: cn("h-9 px-4 text-xs font-semibold rounded-lg whitespace-nowrap justify-center", size !== 'icon' && fixed && "w-32"), 
      md: cn("h-11 px-5 py-2.5 text-sm font-semibold rounded-xl whitespace-nowrap justify-center", size !== 'icon' && fixed && "w-48"), 
      lg: cn("h-13 px-7 text-base font-bold rounded-xl whitespace-nowrap justify-center", size !== 'icon' && fixed && "w-56"), 
      icon: "h-11 w-11 flex items-center justify-center rounded-xl shrink-0 p-0"
    }
    
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-sans tracking-tight transition-all duration-200 ease-out active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 hover:-translate-y-0.5 disabled:hover:translate-y-0 select-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button }
