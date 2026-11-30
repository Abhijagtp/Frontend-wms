import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type SortingState } from '@tanstack/react-table'
import { ArrowDownUp, ArrowRight, ArrowUpRight, Box, PackageSearch, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge, Card, DetailRow, EmptyState, ErrorState, LoadingState, PageHeading, StatusBadge } from '@/components/ui/common'
import { Dialog } from '@/components/ui/dialog'
import { Pagination } from '@/components/shared/Pagination'
import { api } from '@/services/api'
import { useWarehouse } from '@/services/queries'
import { useTransferStore } from '@/store/transfer-ui-store'
import type { Pallet } from '@/types/api'
import { formatDate, formatDateTime, titleCase, useDebounced } from '@/utils/format'

function PalletDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const navigate = useNavigate(); const selectLocation = useTransferStore((s) => s.selectLocation)
  const query = useQuery({ queryKey: ['pallet', id], queryFn: () => api.pallet(id!), enabled: !!id, retry: 1 })
  const pallet = query.data
  const history = useQuery({
    queryKey: ['operations', 'pallet-history', pallet?.pallet_number],
    queryFn: () => api.operations({ search: pallet!.pallet_number, page_size: 20 }),
    enabled: !!pallet?.pallet_number,
    retry: 1,
  })
  const palletOps = (history.data?.data || []).filter((op) => op.pallet_number === pallet?.pallet_number)

  return <Dialog drawer open={!!id} onOpenChange={(open) => { if (!open) onClose() }} title="Pallet details" description="Inventory record and movement history from the warehouse API.">
    {query.isLoading ? <LoadingState /> : query.isError || !pallet ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : <>
      <div className="drawer-hero"><div className="drawer-hero-icon"><Box size={20} /></div><div><strong>{pallet.pallet_number}</strong><small>{pallet.product_name}</small></div></div>
      <div className="drawer-section-title">INVENTORY INFORMATION</div>
      <DetailRow label="Status"><StatusBadge status={pallet.status} /></DetailRow>
      <DetailRow label="Barcode">{pallet.barcode}</DetailRow>
      <DetailRow label="Product">{pallet.product_name}</DetailRow>
      <DetailRow label="Quantity">{pallet.quantity}</DetailRow>
      <DetailRow label="Current location">{pallet.location_code || 'Outside warehouse / Not in stock'}</DetailRow>
      <DetailRow label="Loaded by">{pallet.loaded_by_username || pallet.created_by_username || '—'}</DetailRow>
      <DetailRow label="Unloaded by">{pallet.unloaded_by_username || '—'}</DetailRow>
      <div className="drawer-section-title">RECORD DATES</div>
      <DetailRow label="Created">{formatDateTime(pallet.created_at)}</DetailRow>
      <DetailRow label="Loaded">{formatDateTime(pallet.loaded_at)}</DetailRow>
      <DetailRow label="Unloaded">{formatDateTime(pallet.unloaded_at)}</DetailRow>
      <DetailRow label="Last updated">{formatDateTime(pallet.updated_at)}</DetailRow>
      <div className="drawer-section-title">OPERATION HISTORY</div>
      {history.isLoading ? <LoadingState compact label="Loading history…" /> : palletOps.length === 0 ? <p className="dialog-footnote">No recorded operations for this pallet yet.</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
          {palletOps.map((op) => (
            <div key={op.id} className="summary-box" style={{ padding: '8px 10px', fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                <Badge tone={op.operation_type === 'LOAD' ? 'blue' : op.operation_type === 'TRANSFER' ? 'cyan' : 'amber'}>{titleCase(op.operation_type)}</Badge>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>{formatDateTime(op.created_at)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono">{op.source_location_code || '—'} <ArrowRight size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> {op.destination_location_code || '—'}</span>
                <span style={{ color: 'var(--text-secondary)' }}>by {op.performed_by_username || '—'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {pallet.location_code && <Button variant="primary" style={{ width: '100%', marginTop: 22 }} onClick={() => { selectLocation(pallet.location_code); onClose(); navigate(`/warehouse?location=${encodeURIComponent(pallet.location_code!)}`) }}>View in warehouse <ArrowUpRight size={14} /></Button>}
    </>}
  </Dialog>
}

export function InventoryPage() {
  const [search, setSearch] = useState(''); const [status, setStatus] = useState('IN_STORAGE'); const [location, setLocation] = useState(''); const [page, setPage] = useState(1); const [sorting, setSorting] = useState<SortingState>([{ id: 'created_at', desc: true }]); const [selected, setSelected] = useState<string | null>(null)
  const debouncedSearch = useDebounced(search); const warehouse = useWarehouse()
  const ordering = sorting[0] ? `${sorting[0].desc ? '-' : ''}${sorting[0].id}` : '-created_at'
  const params = { search: debouncedSearch, status, location__code: location, page, page_size: 20, ordering }
  const query = useQuery({ queryKey: ['pallets', params], queryFn: () => api.pallets(params), retry: 1 })
  const columns = useMemo<ColumnDef<Pallet>[]>(() => [
    { accessorKey: 'pallet_number', header: 'Pallet ID', cell: ({ row }) => <button className="table-action" onClick={() => setSelected(row.original.id)}>{row.original.pallet_number}</button> },
    { accessorKey: 'barcode', header: 'Barcode', enableSorting: false, cell: ({ row }) => <span className="mono">{row.original.barcode}</span> },
    { accessorKey: 'product_name', header: 'Product', cell: ({ row }) => <span className="primary-cell">{row.original.product_name}</span> },
    { accessorKey: 'quantity', header: 'Quantity', enableSorting: false },
    { accessorKey: 'location_code', header: 'Location', enableSorting: false, cell: ({ row }) => row.original.location_code ? <span className="location-pill">{row.original.location_code}</span> : <span style={{ color: 'var(--text-muted)' }}>Outside warehouse</span> },
    { accessorKey: 'status', header: 'Status', enableSorting: false, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { accessorKey: 'created_at', header: 'Created', cell: ({ row }) => formatDate(row.original.created_at) },
    { id: 'view', header: '', enableSorting: false, cell: ({ row }) => <button className="icon-button" onClick={() => setSelected(row.original.id)} aria-label={`View ${row.original.pallet_number}`}><ArrowUpRight size={15} /></button> },
  ], [])
  const table = useReactTable({ data: query.data?.data || [], columns, getCoreRowModel: getCoreRowModel(), manualSorting: true, state: { sorting }, onSortingChange: (updater) => { setSorting(updater); setPage(1) } })
  const reset = () => { setSearch(''); setStatus(''); setLocation(''); setPage(1) }
  return <><PageHeading eyebrow="INVENTORY MANAGEMENT" title="Inventory" description="Track current stock and historical unloaded pallet records." action={<Badge tone="neutral">{query.data?.count ?? '—'} records</Badge>} />
    <Card>
      <div className="filter-bar">
        <div className="toolbar-left">
          <Button variant={status === 'IN_STORAGE' ? 'primary' : 'outline'} size="sm" onClick={() => { setStatus('IN_STORAGE'); setPage(1) }}>Current stock</Button>
          <Button variant={status === '' ? 'primary' : 'outline'} size="sm" onClick={() => { setStatus(''); setPage(1) }}>All pallets / History</Button>
          <div className="search-box"><Search size={14} /><input className="input" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search pallet, barcode or product" aria-label="Search inventory" /></div>
          <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Filter by pallet status"><option value="">All statuses</option><option value="IN_STORAGE">In storage</option><option value="UNLOADED">Unloaded</option></select>
          <select className="select" value={location} onChange={(e) => { setLocation(e.target.value); setPage(1) }} aria-label="Filter by location"><option value="">All locations</option>{warehouse.data?.locations.filter((loc) => loc.type === 'STORAGE').map((loc) => <option key={loc.code} value={loc.code}>{loc.code}</option>)}</select>
        </div>
        {(search || status !== 'IN_STORAGE' || location) && <Button variant="ghost" size="sm" onClick={reset}>Show all</Button>}
      </div>
      {query.isLoading ? <LoadingState label="Loading inventory…" /> : query.isError ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : !query.data?.data.length ? <EmptyState title="No pallets found" description="Try a different search or clear your filters to see more records." icon={<PackageSearch size={22} />} action={<Button variant="outline" size="sm" onClick={reset}>Show all pallets</Button>} /> : <div className="table-wrap"><table className="data-table"><thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>{group.headers.map((header) => <th key={header.id}>{header.isPlaceholder ? null : header.column.getCanSort() ? <button className="table-sort" onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())}<ArrowDownUp size={11} />{header.column.getIsSorted() && <span>{header.column.getIsSorted() === 'asc' ? '↑' : '↓'}</span>}</button> : flexRender(header.column.columnDef.header, header.getContext())}</th>)}</tr>)}</thead><tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody></table></div>}
      {query.data && <Pagination page={page} pageSize={20} count={query.data.count} hasPrevious={!!query.data.previous} hasNext={!!query.data.next} onPage={setPage} />}
    </Card><PalletDrawer id={selected} onClose={() => setSelected(null)} />
  </>
}
