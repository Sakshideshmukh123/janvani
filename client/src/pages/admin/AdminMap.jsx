import 'leaflet/dist/leaflet.css';
import { useState } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, Tooltip } from 'react-leaflet';
import { Link } from 'react-router';
import { adminApi } from '../../api/endpoints.js';
import { DEPARTMENT_CODES, PRIORITIES } from '../../components/complaint/adminConstants.js';
import { OSM_TILES, PRIORITY_COLORS, priorityIcon } from '../../components/complaint/mapUtils.js';
import { FilterSelect } from '../../components/ui/Field.jsx';
import { PageHeader, Panel } from '../../components/ui/Layout.jsx';
import { ErrorState, LoadingBlock } from '../../components/ui/States.jsx';
import { useLabels, useMeta } from '../../context/MetaContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { formatDate } from '../../utils/format.js';

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
      {PRIORITIES.map((p) => (
        <span key={p} className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(16,24,40,.35)]" style={{ background: PRIORITY_COLORS[p] }} />
          {p} · {{ P1: 'Critical', P2: 'Normal', P3: 'Low' }[p]}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full border-2 border-dashed border-ink-soft" /> Demo record
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-full border border-brand-600 bg-brand-500/20" /> Issue cluster
      </span>
    </div>
  );
}

export default function AdminMap() {
  const labels = useLabels();
  const { meta } = useMeta();
  const [filters, setFilters] = useState({ priority: '', department: '', status: 'open', includeDemo: 'true' });
  const key = JSON.stringify(filters);
  const { data, error, loading, reload } = useAsync(() => {
    const params = JSON.parse(key);
    Object.keys(params).forEach((k) => !params[k] && delete params[k]);
    return adminApi.map(params);
  }, [key]);
  const set = (field) => (event) => setFilters((prev) => ({ ...prev, [field]: event.target.value }));
  const center = meta?.map ?? { lat: 18.5204, lng: 73.8567, zoom: 12 };

  return (
    <div>
      <PageHeader title="Issue map" subtitle="Complaints with a pinned location. Only citizen-provided pins are shown for real reports." />
      <Panel
        bodyClassName="p-0"
        actions={<Legend />}
        title={
          <span className="flex flex-wrap items-center gap-2">
            <FilterSelect label="Priority" value={filters.priority} onChange={set('priority')}>
              <option value="">All priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {labels.priority(p)}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect label="Department" value={filters.department} onChange={set('department')}>
              <option value="">All departments</option>
              {DEPARTMENT_CODES.map((code) => (
                <option key={code} value={code}>
                  {labels.department(code)}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect label="Status" value={filters.status} onChange={set('status')}>
              <option value="open">Open only</option>
              <option value="all">All statuses</option>
            </FilterSelect>
            <FilterSelect label="Demo data" value={filters.includeDemo} onChange={set('includeDemo')}>
              <option value="true">Include demo data</option>
              <option value="false">Real reports only</option>
            </FilterSelect>
          </span>
        }
      >
        <div className="relative h-[calc(100vh-260px)] min-h-[420px]">
          {error && <ErrorState error={error} onRetry={reload} />}
          {!error && (
            <MapContainer center={[center.lat, center.lng]} zoom={center.zoom ?? 12} className="h-full w-full rounded-b-xl">
              <TileLayer url={OSM_TILES.url} attribution={OSM_TILES.attribution} />
              {(data?.clusters ?? []).map((cluster) => (
                <Circle
                  key={`${cluster.locality}-${cluster.category}`}
                  center={[cluster.center.lat, cluster.center.lng]}
                  radius={250 + cluster.count * 60}
                  pathOptions={{ color: '#0e7c72', weight: 1.5, fillColor: '#16968a', fillOpacity: 0.12 }}
                >
                  <Tooltip>
                    Cluster: {cluster.count} × {labels.category(cluster.category)} in {cluster.locality}
                  </Tooltip>
                </Circle>
              ))}
              {(data?.markers ?? []).map((c) => (
                <Marker key={c.id} position={[c.coordinates.lat, c.coordinates.lng]} icon={priorityIcon(c.priority, { demo: c.isDemo })}>
                  <Popup>
                    <div className="min-w-52 text-[13px] leading-snug">
                      <p className="font-mono font-semibold">
                        {c.complaintId} {c.isDemo && <span className="ml-1 font-sans text-[11px] text-muted uppercase">Demo</span>}
                      </p>
                      <p className="mt-1">{labels.category(c.category)}</p>
                      <p className="text-muted">{labels.department(c.department)}</p>
                      <p className="mt-1">
                        <span style={{ color: PRIORITY_COLORS[c.priority] }} className="font-semibold">
                          {labels.priority(c.priority)}
                        </span>{' '}
                        · {labels.status(c.status)}
                      </p>
                      <p className="text-muted">
                        {[c.landmark, c.locality].filter(Boolean).join(', ')} · {formatDate(c.createdAt)}
                      </p>
                      <Link to={`/admin/complaints/${c.id}`} className="mt-1.5 inline-block font-medium text-brand-700">
                        Open complaint →
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
          {loading && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-surface/50">
              <LoadingBlock className="py-0" />
            </div>
          )}
        </div>
        {data && (
          <p className="border-t border-line px-5 py-2.5 text-xs text-muted">
            {data.markers.length} complaint(s) on the map · {data.clusters.length} cluster(s). Complaints without a pinned location
            are not plotted and remain in the complaints list.
          </p>
        )}
      </Panel>
    </div>
  );
}
