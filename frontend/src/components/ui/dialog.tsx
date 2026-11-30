import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/utils/format'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  headerExtra?: ReactNode
  children: ReactNode
  drawer?: boolean
  bottomSheet?: boolean
  className?: string
}

export function Dialog({ open, onOpenChange, title, description, headerExtra, children, drawer, bottomSheet, className }: Props) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay" />
        <DialogPrimitive.Content
          className={cn(
            'dialog-content',
            drawer && 'drawer-content',
            bottomSheet && 'bottom-sheet-content',
            className,
          )}
        >
          {bottomSheet && <div className="bottom-sheet-handle" aria-hidden="true" />}
          <div className="dialog-heading">
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <DialogPrimitive.Title className={cn('dialog-title', bottomSheet && 'mono')}>{title}</DialogPrimitive.Title>
                {headerExtra}
              </div>
              {description && <DialogPrimitive.Description className="dialog-description">{description}</DialogPrimitive.Description>}
            </div>
            <DialogPrimitive.Close className="icon-button dialog-close" aria-label="Close">
              <X size={17} />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
