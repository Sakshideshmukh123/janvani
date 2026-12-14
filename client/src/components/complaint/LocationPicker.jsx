import { Crosshair, MapPin, X } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useMeta } from '../../context/MetaContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { Button } from '../ui/Button.jsx';
import { Spinner } from '../ui/States.jsx';

const PickerMap = lazy(() => import('./PickerMap.jsx'));

const round = (value) => Math.round(value * 1e6) / 1e6;

/**
 * Optional exact location. Coordinates only ever come from the citizen:
 * their device location (with permission) or a point they click on the map.
 */
export function LocationPicker({ value, onChange }) {
  const { t } = useI18n();
  const { meta } = useMeta();
  const [showMap, setShowMap] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(null);

  const set = (point) => {
    setError(null);
    onChange(point ? { lat: round(point.lat), lng: round(point.lng) } : null);
  };

  const useDeviceLocation = () => {
    if (!navigator.geolocation) {
      setError(t('report.locationDenied'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        set({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      () => {
        setLocating(false);
        setError(t('report.locationDenied'));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const center = value ?? meta?.map ?? { lat: 18.5204, lng: 73.8567 };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" icon={Crosshair} loading={locating} onClick={useDeviceLocation}>
          {locating ? t('report.locating') : t('report.useMyLocation')}
        </Button>
        <Button type="button" variant="secondary" size="sm" icon={MapPin} onClick={() => setShowMap((v) => !v)}>
          {showMap ? t('report.hideMap') : t('report.pickOnMap')}
        </Button>
        {value && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 text-[13px] text-brand-800">
            {t('report.locationPinned', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) })}
            <button type="button" onClick={() => set(null)} aria-label={t('report.removeLocation')} className="rounded hover:bg-brand-100">
              <X className="size-3.5" />
            </button>
          </span>
        )}
      </div>
      {error && <p className="mt-1.5 text-[13px] text-p2">{error}</p>}
      {showMap && (
        <div className="mt-3">
          <div className="h-64 overflow-hidden rounded-lg border border-line">
            <Suspense fallback={<div className="flex h-full items-center justify-center"><Spinner /></div>}>
              <PickerMap center={center} zoom={value ? 16 : meta?.map?.zoom ?? 12} value={value} onPick={set} />
            </Suspense>
          </div>
          <p className="mt-1.5 text-xs text-muted">{t('report.mapHint')}</p>
        </div>
      )}
    </div>
  );
}
