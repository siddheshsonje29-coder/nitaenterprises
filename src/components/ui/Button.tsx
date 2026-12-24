import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B82E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090D] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        gold: 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] text-[#08090D] font-semibold shadow-[0_8px_28px_-8px_rgba(245,184,46,0.55)] hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0',
        outlineGold:
          'border border-[#F5B82E]/45 bg-[#12141A]/75 text-white hover:border-[#F5B82E] hover:bg-[#F5B82E]/10 hover:text-[#F5B82E]',
        ghost:
          'text-[#B8BAC2] hover:text-[#F5B82E] hover:bg-white/5',
      },
      size: {
        sm: 'h-9 px-4 text-xs',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-7 text-sm sm:text-base',
      },
    },
    defaultVariants: {
      variant: 'gold',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}
