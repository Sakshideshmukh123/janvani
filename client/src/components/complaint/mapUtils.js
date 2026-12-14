import L from 'leaflet';

export const PRIORITY_COLORS = { P1: '#d92d20', P2: '#e8740c', P3: '#079455' };

export const OSM_TILES = {
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

/** Round marker coloured by priority. Demo records get a dashed outline so they are distinguishable. */
export function priorityIcon(priority, { demo = false, selected = false } = {}) {
  const color = PRIORITY_COLORS[priority] ?? '#667085';
  const size = selected ? 22 : 16;
  const border = demo ? `2px dashed #ffffff` : `2px solid #ffffff`;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:${border};box-shadow:0 0 0 1px rgba(16,24,40,.35),0 1px 3px rgba(16,24,40,.3)"></span>`,
  });
}

export const pinIcon = L.divIcon({
  className: '',
  iconSize: [26, 34],
  iconAnchor: [13, 33],
  html: `<svg width="26" height="34" viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg"><path d="M13 33s11-11.2 11-19.5C24 6.6 19.1 1.5 13 1.5S2 6.6 2 13.5C2 21.8 13 33 13 33z" fill="#0e7c72" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13.5" r="4" fill="#fff"/></svg>`,
});
