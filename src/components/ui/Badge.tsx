import * as React from "react"
import { cn } from "@/src/lib/utils"

function Badge({ className, variant = "default", ...props }: React.HTMLAttributes<HTMLDivElement> & { variant?: "default" | "success" | "warning" | "error" | "outline" }) {
  const variants = {
    default: "bg-[#1A1A1A] text-[#D0D0D0] border border-[#2A2A2A]",
    success: "bg-emerald-950/30 text-emerald-400 border border-emerald-500/20",
    warning: "bg-amber-950/20 text-amber-400 border border-amber-500/20",
    error: "bg-red-950/20 text-red-400 border border-red-500/20",
    outline: "text-zinc-300 border border-[#2A2A2A]"
  }

  return (
    <div className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors", variants[variant], className)} {...props} />
  )
}

export { Badge }
