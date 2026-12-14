import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import { OSM_TILES, pinIcon } from './mapUtils.js';

function ClickToPlace({ onPick }) {
  useMapEvents({
    click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng }),
  });
  return null;
}

/** Clickable map used by LocationPicker (loaded on demand). */
export default function PickerMap({ center, zoom, value, onPick }) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} className="h-full w-full">
      <TileLayer url={OSM_TILES.url} attribution={OSM_TILES.attribution} />
      <ClickToPlace onPick={onPick} />
      {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} />}
    </MapContainer>
  );
}
