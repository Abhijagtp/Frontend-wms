import * as Tooltip from '@radix-ui/react-tooltip'
import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme, type ThemePreference } from '@/hooks/useTheme'
import { cn } from '@/utils/format'

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light mode', icon: Sun },
  { value: 'dark', label: 'Dark mode', icon: Moon },
  { value: 'system', label: 'System appearance', icon: Monitor },
]

export function ThemeToggle() {
  const { themePreference, resolvedTheme, setThemePreference } = useTheme()

  return (
    <div className="theme-toggle" role="group" aria-label="Theme appearance">
      {OPTIONS.map((opt) => {
        const Icon = opt.icon
        const active = themePreference === opt.value
        const tooltipText = opt.value === 'system'
          ? `System (${resolvedTheme})`
          : opt.label
        return (
          <Tooltip.Root key={opt.value}>
            <Tooltip.Trigger asChild>
              <button
                type="button"
                className={cn('theme-toggle-btn', active && 'active')}
                onClick={() => setThemePreference(opt.value)}
                aria-label={opt.label}
                aria-pressed={active}
                data-theme-option={opt.value}
              >
                <Icon size={14} strokeWidth={1.9} />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content side="bottom" sideOffset={8} className="tooltip-content">
                {tooltipText}
                <Tooltip.Arrow className="tooltip-arrow" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        )
      })}
    </div>
  )
}
