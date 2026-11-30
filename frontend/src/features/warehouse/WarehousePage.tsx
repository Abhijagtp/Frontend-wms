import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Box, MapPin, RefreshCw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge, Card, DetailRow, EmptyState, ErrorState, LoadingState, PageHeading, SectionHeading, StatusBadge } from '@/components/ui/common'
import { Dialog } from '@/components/ui/dialog'
import { WarehouseMap } from '@/components/warehouse/WarehouseMap'
import { OperationDialog } from '@/components/operations/OperationDialog'
import { TransferDialog } from '@/components/operations/TransferDialog'
import { useLocation as useLocationQuery, useWarehouse } from '@/services/queries'
import { canOperate, useAuthStore } from '@/store/auth-store'
import { useTransferStore } from '@/store/transfer-ui-store'
import { formatDateTime, formatTime } from '@/utils/format'
import type { LocationDetail, OperationType } from '@/types/api'

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 760px)').matches
      : false,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(max-width: 760px)')
    const onChange = () => setIsMobile(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return isMobile
}

function LocationStatusPill({ data }: { data: LocationDetail }) {
  if (data.type === 'TRANSFER') return <Badge tone="amber">Transfer point</Badge>
  return <StatusBadge status={data.is_occupied ? 'OCCUPIED' : 'FREE'} />
}

function LocationDetailsBody({ data, showHeaderCode = true }: { data: LocationDetail; showHeaderCode?: boolean }) {
  return (
    <>
      {showHeaderCode && (
        <>
          <div className="location-code">{data.code}</div>
          <div className="location-type">
            <span
              className="connection-dot"
              style={{
                background: data.type === 'TRANSFER'
                  ? 'var(--transfer)'
                  : data.is_occupied
                    ? 'var(--occupied)'
                    : 'var(--available)',
              }}
            />
            {data.type === 'TRANSFER' ? 'Transfer point' : 'Storage location'}
          </div>
        </>
      )}
      <div className="location-details">
        <DetailRow label="Location status"><LocationStatusPill data={data} /></DetailRow>
        <DetailRow label="Configuration">{data.is_active ? 'Active' : 'Inactive'}</DetailRow>
        <DetailRow label="Grid position">Column {data.column_label}, row {data.row_number}</DetailRow>
      </div>
      {data.type === 'TRANSFER' ? (
        <div className="location-callout amber">
          A1 is the transfer point. Pallets pass through here and are never permanently stored at this location.
        </div>
      ) : data.pallet ? (
        <>
          <div className="drawer-section-title">PALLET IN LOCATION</div>
          <div className="drawer-hero">
            <div className="drawer-hero-icon"><Box size={19} /></div>
            <div>
              <strong>{data.pallet.pallet_number}</strong>
              <small>{data.pallet.product_name}</small>
            </div>
          </div>
          <div className="location-details">
            <DetailRow label="Pallet status"><StatusBadge status={data.pallet.status} /></DetailRow>
            <DetailRow label="Barcode"><span className="mono">{data.pallet.barcode}</span></DetailRow>
            <DetailRow label="Quantity"><span className="mono">{data.pallet.quantity}</span></DetailRow>
            <DetailRow label="Loaded by">{data.pallet.loaded_by_username || data.pallet.created_by_username || '—'}</DetailRow>
            <DetailRow label="Loaded at"><span className="mono">{formatDateTime(data.pallet.loaded_at)}</span></DetailRow>
          </div>
        </>
      ) : (
        <div className="location-callout">
          This storage location is currently available. One pallet can be stored here.
        </div>
      )}
    </>
  )
}

function LocationActionButtons({
  data,
  active,
  onLoad,
  onUnload,
  onTransfer,
}: {
  data: LocationDetail
  active: boolean
  onLoad: () => void
  onUnload: () => void
  onTransfer: () => void
}) {
  const role = useAuthStore((s) => s.session!.user.role)
  if (data.type === 'TRANSFER' || !canOperate(role)) return null
  return (
    <>
      {data.is_occupied ? (
        <>
          <Button variant="secondary" onClick={onUnload} disabled={active}>
            <ArrowUpFromLine size={15} /> Unload pallet
          </Button>
          <Button variant="outline" onClick={onTransfer} disabled={active}>
            <ArrowLeftRight size={15} /> Transfer
          </Button>
        </>
      ) : (
        <Button variant="primary" onClick={onLoad} disabled={!data.is_active || active}>
          <ArrowDownToLine size={15} /> Load pallet
        </Button>
      )}
      {active && <span className="field-hint">Wait for the current visualization to finish.</span>}
    </>
  )
}

function LocationInspector({
  code,
  isMobile,
  mobileOpen,
  onMobileOpenChange,
}: {
  code: string | null
  isMobile: boolean
  mobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
}) {
  const query = useLocationQuery(code)
  const role = useAuthStore((s) => s.session!.user.role)
  const active = useTransferStore((s) => s.active)
  const [mode, setMode] = useState<OperationType | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)

  useEffect(() => {
    setMode(null)
    setTransferOpen(false)
  }, [code])

  const openLoad = () => {
    if (isMobile) onMobileOpenChange(false)
    setMode('LOAD')
  }
  const openUnload = () => {
    if (isMobile) onMobileOpenChange(false)
    setMode('UNLOAD')
  }
  const openTransfer = () => {
    if (isMobile) onMobileOpenChange(false)
    setTransferOpen(true)
  }

  return (
    <>
      <Card className="location-panel">
        <div className="location-panel-top">
          <h2>Location details</h2>
          <MapPin size={15} color="var(--text-secondary)" />
        </div>
        {!code ? (
          <EmptyState title="Select a location" description="Choose any position on the map to inspect its details." icon={<MapPin size={23} />} />
        ) : query.isLoading ? (
          <LoadingState label="Retrieving location…" />
        ) : query.isError || !query.data ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} title="Location unavailable" />
        ) : (
          <>
            <LocationDetailsBody data={query.data} />
            <div className="location-actions">
              <LocationActionButtons
                data={query.data}
                active={!!active}
                onLoad={openLoad}
                onUnload={openUnload}
                onTransfer={openTransfer}
              />
            </div>
          </>
        )}
      </Card>

      {isMobile && code && (
        <Dialog
          bottomSheet
          open={mobileOpen}
          onOpenChange={onMobileOpenChange}
          title={code}
          description={query.data ? (query.data.type === 'TRANSFER' ? 'Transfer point' : `Storage location · Column ${query.data.column_label}, row ${query.data.row_number}`) : 'Loading location details'}
          headerExtra={query.data ? <LocationStatusPill data={query.data} /> : undefined}
        >
          <div className="bottom-sheet-body">
            {query.isLoading ? (
              <LoadingState compact label="Retrieving location…" />
            ) : query.isError || !query.data ? (
              <ErrorState compact error={query.error} onRetry={() => query.refetch()} title="Location unavailable" />
            ) : (
              <LocationDetailsBody data={query.data} showHeaderCode={false} />
            )}
          </div>
          {query.data && query.data.type !== 'TRANSFER' && canOperate(role) && (
            <div className="bottom-sheet-footer">
              <LocationActionButtons
                data={query.data}
                active={!!active}
                onLoad={openLoad}
                onUnload={openUnload}
                onTransfer={openTransfer}
              />
            </div>
          )}
        </Dialog>
      )}

      {query.data && mode && (
        <OperationDialog
          location={query.data}
          mode={mode}
          open={!!mode}
          onOpenChange={(open) => { if (!open) setMode(null) }}
        />
      )}
      {query.data && transferOpen && (
        <TransferDialog
          location={query.data}
          open={transferOpen}
          onOpenChange={setTransferOpen}
        />
      )}
    </>
  )
}

export function WarehousePage() {
  const warehouse = useWarehouse()
  const route = useLocation()
  const selected = useTransferStore((s) => s.selectedLocation)
  const selectLocation = useTransferStore((s) => s.selectLocation)
  const isMobile = useIsMobile()
  const [mobileModalOpen, setMobileModalOpen] = useState(false)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const code = new URLSearchParams(route.search).get('location')
    if (code) {
      selectLocation(code.toUpperCase())
      if (isMobile) setMobileModalOpen(true)
    }
  }, [route.search, selectLocation, isMobile])

  const onSelect = useCallback(
    (code: string) => {
      selectLocation(code)
      if (isMobile) setMobileModalOpen(true)
    },
    [selectLocation, isMobile],
  )

  return (
    <>
      <PageHeading
        eyebrow="WAREHOUSE WORKSPACE"
        title="Warehouse"
        description="Explore storage locations and manage pallet movements."
        action={
          <Button variant="outline" onClick={() => warehouse.refetch()} disabled={warehouse.isFetching}>
            <RefreshCw size={14} /> Refresh map
          </Button>
        }
      />
      {!warehouse.data ? (
        warehouse.isLoading ? (
          <Card><LoadingState label="Loading warehouse map…" /></Card>
        ) : (
          <Card><ErrorState error={warehouse.error} title="Unable to retrieve warehouse data" onRetry={() => warehouse.refetch()} /></Card>
        )
      ) : (
        <>
          {warehouse.isError && (
            <div className="inline-warning">Connection issue. Showing data last refreshed at {formatTime(warehouse.dataUpdatedAt)}.</div>
          )}
          <div className="workspace-grid">
            <Card className="workspace-map">
              <div className="card-heading">
                <SectionHeading
                  eyebrow="INTERACTIVE FLOOR PLAN"
                  title="Storage locations"
                  description="25 positions · A1 is the transfer point"
                  action={<Badge tone="cyan">{warehouse.data.occupied} / {warehouse.data.storage_capacity} occupied</Badge>}
                />
              </div>
              <div className="workspace-toolbar">
                <div className="toolbar-left">
                  <div className="search-box">
                    <Search size={14} />
                    <input
                      className="input"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search location (e.g. C3)"
                      aria-label="Search locations"
                    />
                  </div>
                  <select className="select" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter locations">
                    <option value="ALL">All locations</option>
                    <option value="FREE">Available</option>
                    <option value="OCCUPIED">Occupied</option>
                  </select>
                </div>
                <span className="map-footnote">{filter !== 'ALL' || search.trim() ? 'Non-matching locations are dimmed' : 'Select a cell to inspect'}</span>
              </div>
              <WarehouseMap data={warehouse.data} selected={selected} onSelect={onSelect} filter={filter} search={search.trim()} />
              <div className="capacity-strip">
                <span>Storage occupancy</span>
                <div className="inline-progress">
                  <span style={{ width: `${warehouse.data.storage_capacity ? (warehouse.data.occupied / warehouse.data.storage_capacity) * 100 : 0}%` }} />
                </div>
                <strong>{warehouse.data.storage_capacity ? Math.round((warehouse.data.occupied / warehouse.data.storage_capacity) * 1000) / 10 : 0}%</strong>
                <span>{warehouse.data.free} available</span>
              </div>
            </Card>
            <LocationInspector
              code={selected}
              isMobile={isMobile}
              mobileOpen={mobileModalOpen}
              onMobileOpenChange={setMobileModalOpen}
            />
          </div>
        </>
      )}
    </>
  )
}
