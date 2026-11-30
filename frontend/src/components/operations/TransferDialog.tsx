import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, ArrowRight } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { DetailRow, Field, Spinner } from '@/components/ui/common'
import { api } from '@/services/api'
import { useWarehouse } from '@/services/queries'
import { useAuthStore } from '@/store/auth-store'
import { useTransferStore } from '@/store/transfer-ui-store'
import type { LocationDetail } from '@/types/api'

export function TransferDialog({ location, open, onOpenChange }: { location: LocationDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient()
  const warehouse = useWarehouse()
  const user = useAuthStore((s) => s.session!.user)
  const startTransfer = useTransferStore((s) => s.startTransfer)
  const attachOperation = useTransferStore((s) => s.attachOperation)
  const active = useTransferStore((s) => s.active)

  const [destination, setDestination] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const availableLocations = useMemo(
    () => (warehouse.data?.locations || []).filter((loc) => loc.type === 'STORAGE' && loc.status === 'FREE' && loc.code !== location.code),
    [warehouse.data, location.code],
  )

  useEffect(() => {
    if (open) {
      setError('')
      setDestination(availableLocations[0]?.code || '')
    }
  }, [open, location.code, availableLocations])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (pending || active || !location.pallet || !destination) return
    setPending(true)
    setError('')
    try {
      const result = await api.transfer({
        pallet_number: location.pallet.pallet_number,
        source_location: location.code,
        destination_location: destination,
      })
      startTransfer({
        type: 'TRANSFER',
        palletNumber: result.pallet_number,
        source: result.source_location,
        destination: result.destination_location,
        operationId: result.operation_id,
        backendStatus: result.result,
        performedBy: user.username,
      })
      attachOperation(result.pallet_number, 'TRANSFER', {
        operationId: result.operation_id,
        backendStatus: result.result,
        performedBy: user.username,
        timestamp: new Date().toISOString(),
      })
      void Promise.all(
        ['warehouse', 'location', 'pallets', 'pallet', 'pallet-number', 'operations', 'operation', 'analytics', 'shuttle']
          .map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ).catch(() => { /* Queries expose their own refresh errors. */ })
      toast.success('Transfer confirmed', { description: `${result.pallet_number}: ${result.source_location} → ${result.destination_location}.` })
      onOpenChange(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'The transfer could not be completed.'
      setError(message)
      toast.error('Transfer failed', { description: message })
      void queryClient.invalidateQueries({ queryKey: ['warehouse'] })
      void queryClient.invalidateQueries({ queryKey: ['location', location.code] })
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => { if (!pending) onOpenChange(next) }}
      title="Transfer pallet"
      description="Move this pallet directly to an available storage location."
    >
      <form onSubmit={handleSubmit}>
        <div className="dialog-body">
          <div className="summary-box">
            <DetailRow label="Pallet">{location.pallet?.pallet_number || '—'}</DetailRow>
            <DetailRow label="Source location">{location.code}</DetailRow>
            <DetailRow label="Route">
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {location.code} <ArrowRight size={13} /> {destination || '—'}
              </span>
            </DetailRow>
          </div>
          <Field label="Destination storage location" htmlFor="transfer-destination" hint="Only available storage locations (excluding A1 and current source) are listed.">
            <select
              id="transfer-destination"
              className="select"
              style={{ width: '100%' }}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              disabled={pending || availableLocations.length === 0}
            >
              {availableLocations.length === 0 ? (
                <option value="">No available storage locations</option>
              ) : (
                availableLocations.map((loc) => (
                  <option key={loc.code} value={loc.code}>{loc.code}</option>
                ))
              )}
            </select>
          </Field>
          <p className="dialog-footnote">
            <ArrowLeftRight size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 5 }} />
            Direct logical storage-to-storage transfer; A1 is not used as permanent storage.
          </p>
          {error && <div className="form-error" role="alert">{error}</div>}
          {active && <div className="form-error">Wait for the current visualization to finish before starting another.</div>}
        </div>
        <div className="dialog-footer">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={pending || !!active || !destination || !location.pallet}>
            {pending ? <><Spinner /> Transferring…</> : <>Confirm transfer <ArrowRight size={14} /></>}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
