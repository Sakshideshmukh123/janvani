import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { OSM_TILES, priorityIcon } from './mapUtils.js';

/** Small read-only map showing one complaint's pinned location. */
export function LocationMap({ coordinates, priority, demo = false, className = 'h-48' }) {
  if (!coordinates) return null;
  return (
    <div className={`overflow-hidden rounded-lg border border-line ${className}`}>
      <MapContainer
        center={[coordinates.lat, coordinates.lng]}
        zoom={16}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer url={OSM_TILES.url} attribution={OSM_TILES.attribution} />
        <Marker position={[coordinates.lat, coordinates.lng]} icon={priorityIcon(priority, { demo, selected: true })} />
      </MapContainer>
    </div>
  );
}
