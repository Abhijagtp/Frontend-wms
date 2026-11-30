import { cn } from '@/utils/format'

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="8" fill="#9D633D" />
      <path d="M20 8 30.5 14v12L20 32 9.5 26V14L20 8Z" stroke="#F7F6F1" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="m10 14.3 10 5.7 10-5.7M20 20v11.5" stroke="#F7F6F1" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('brand', className)}>
      <BrandMark />
      <div className={cn('brand-copy', compact && 'brand-hidden')}>
        <strong>WAREHOUSE<span>OS</span></strong>
        <small>WAREHOUSE MANAGEMENT</small>
      </div>
    </div>
  )
}
