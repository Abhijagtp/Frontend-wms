import { Check, LockKeyhole, Monitor, Moon, Server, Sun } from 'lucide-react'
import { Badge, Card, DetailRow, PageHeading, SectionHeading } from '@/components/ui/common'
import { ConnectionStatus } from '@/components/shared/ConnectionStatus'
import { useTheme, type ThemePreference } from '@/hooks/useTheme'
import { API_BASE_URL } from '@/services/api-client'
import { useAuthStore } from '@/store/auth-store'
import { cn, formatDate, titleCase } from '@/utils/format'

const APPEARANCE_OPTIONS: Array<{ value: ThemePreference; label: string; description: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', description: 'Warm stone surfaces for bright environments.', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Graphite charcoal surfaces for low-light operations.', icon: Moon },
  { value: 'system', label: 'System', description: 'Matches your operating system appearance.', icon: Monitor },
]

export function SettingsPage() {
  const user = useAuthStore((s) => s.session!.user)
  const { themePreference, resolvedTheme, setThemePreference } = useTheme()

  return (
    <>
      <PageHeading eyebrow="WORKSPACE PREFERENCES" title="Settings" description="Account, appearance, and connection information for this workspace." />
      <div className="settings-grid">
        <Card className="settings-card">
          <SectionHeading title="Your account" description="Current authenticated user" action={<LockKeyhole size={16} color="var(--text-secondary)" />} />
          <DetailRow label="Username"><span className="mono">{user.username}</span></DetailRow>
          <DetailRow label="Name">{[user.first_name, user.last_name].filter(Boolean).join(' ') || '—'}</DetailRow>
          <DetailRow label="Email">{user.email || '—'}</DetailRow>
          <DetailRow label="Role"><Badge tone="cyan">{titleCase(user.role)}</Badge></DetailRow>
          <DetailRow label="Joined"><span className="mono">{formatDate(user.date_joined)}</span></DetailRow>
          <p className="dialog-footnote">Contact an administrator to change your account information.</p>
        </Card>

        <Card className="settings-card">
          <SectionHeading title="Appearance & workspace" description="Theme preference and backend connection" action={<Monitor size={16} color="var(--text-secondary)" />} />
          <div className="theme-selector" role="radiogroup" aria-label="Appearance preference">
            {APPEARANCE_OPTIONS.map((option) => {
              const Icon = option.icon
              const active = themePreference === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={cn('theme-option', active && 'active')}
                  onClick={() => setThemePreference(option.value)}
                >
                  <div className="theme-option-head">
                    <Icon size={15} />
                    {active && <Check size={14} color="var(--accent)" />}
                  </div>
                  <strong>{option.label}</strong>
                  <small>{option.description}</small>
                </button>
              )
            })}
          </div>
          <DetailRow label="Active theme">{titleCase(resolvedTheme)}{themePreference === 'system' ? ' (via system)' : ''}</DetailRow>
          <DetailRow label="API base URL"><span className="mono">{API_BASE_URL}</span></DetailRow>
          <DetailRow label="API connectivity"><ConnectionStatus showTime={false} /></DetailRow>
          <DetailRow label="Warehouse refresh">Every 5 seconds while visible</DetailRow>
          <p className="dialog-footnote"><Server size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} /> The backend is the source of truth. Visual shuttle movement is not physical telemetry.</p>
        </Card>
      </div>
    </>
  )
}
