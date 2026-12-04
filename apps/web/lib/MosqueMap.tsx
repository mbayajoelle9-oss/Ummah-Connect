'use client';
import { useEffect, useRef, useState } from 'react';

/* Carte OpenStreetMap via Leaflet chargé à la demande depuis un CDN (aucune dépendance npm).
   Deux modes : vue d'ensemble (points) ou sélection d'une position (onPick : clic sur la carte ou glissement du repère). */

declare global { interface Window { L?: any } }

export type MapPoint = { id: string; name: string; lat: number; lng: number; label?: string };
export type LatLng = { lat: number; lng: number };

const LEAFLET = '1.9.4';
const KINSHASA: [number, number] = [-4.325, 15.322];
let loader: Promise<any> | null = null;

function loadLeaflet(): Promise<any> {
  if (window.L) return Promise.resolve(window.L);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const base = `https://cdnjs.cloudflare.com/ajax/libs/leaflet/${LEAFLET}`;
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = `${base}/leaflet.min.css`;
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = `${base}/leaflet.min.js`; js.async = true;
    js.onload = () => resolve(window.L);
    js.onerror = () => { loader = null; reject(new Error('Leaflet indisponible')); };
    document.head.appendChild(js);
  });
  return loader;
}

// Repère dessiné en CSS : aucune image externe à charger.
const pinHtml = (color: string) =>
  `<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;background:${color};border:2px solid #C9A227;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.4)"></span>`;

export default function MosqueMap({ points = [], selectedId, picked, onPick, height = 360 }: {
  points?: MapPoint[]; selectedId?: string | null; picked?: LatLng | null; onPick?: (lat: number, lng: number) => void; height?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const markers = useRef<Record<string, any>>({});
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const sig = JSON.stringify(points.map((p) => [p.id, p.name, p.lat, p.lng, p.label]));

  // Création de la carte
  useEffect(() => {
    let dead = false;
    loadLeaflet().then((L) => {
      if (dead || !el.current) return;
      const m = L.map(el.current, { scrollWheelZoom: false }).setView(KINSHASA, 11);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(m);
      layer.current = L.layerGroup().addTo(m);
      m.on('click', (e: any) => onPickRef.current?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
      map.current = m;
      setReady(true);
      setTimeout(() => m.invalidateSize(), 150); // la carte peut s'ouvrir dans une fenêtre encore en cours d'affichage
    }).catch(() => { if (!dead) setError("La carte n'a pas pu être chargée. Vérifiez votre connexion."); });
    return () => { dead = true; map.current?.remove(); map.current = null; setReady(false); };
  }, []);

  // Repères
  useEffect(() => {
    const L = window.L, m = map.current;
    if (!ready || !L || !m) return;
    layer.current.clearLayers();
    markers.current = {};

    if (onPickRef.current) {
      if (!picked) return;
      const mk = L.marker([picked.lat, picked.lng], { draggable: true, icon: L.divIcon({ className: '', html: pinHtml('#064E3B'), iconSize: [22, 22], iconAnchor: [11, 26] }) }).addTo(layer.current);
      mk.on('dragend', () => { const p = mk.getLatLng(); onPickRef.current?.(+p.lat.toFixed(6), +p.lng.toFixed(6)); });
      if (!m.getBounds().contains([picked.lat, picked.lng]) || m.getZoom() < 13) m.setView([picked.lat, picked.lng], Math.max(m.getZoom(), 15));
      return;
    }

    const pts: MapPoint[] = JSON.parse(sig).map(([id, name, lat, lng, label]: any) => ({ id, name, lat, lng, label }));
    for (const p of pts) {
      const box = document.createElement('div'); // textContent : les noms saisis par les utilisateurs ne sont jamais interprétés comme du HTML
      const b = document.createElement('strong'); b.textContent = p.name; box.appendChild(b);
      if (p.label) { box.appendChild(document.createElement('br')); box.appendChild(document.createTextNode(p.label)); }
      markers.current[p.id] = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: pinHtml('#064E3B'), iconSize: [22, 22], iconAnchor: [11, 26] }) }).bindPopup(box).addTo(layer.current);
    }
    if (pts.length === 1) m.setView([pts[0].lat, pts[0].lng], 15);
    else if (pts.length > 1) m.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 15 });
  }, [ready, sig, picked?.lat, picked?.lng]);

  // Zoom sur une mosquée choisie dans la liste
  useEffect(() => {
    const m = map.current, mk = selectedId ? markers.current[selectedId] : null;
    if (!ready || !m || !mk) return;
    m.setView(mk.getLatLng(), Math.max(m.getZoom(), 15));
    mk.openPopup();
  }, [selectedId, ready, sig]);

  return (
    <div className="relative isolate rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700" style={{ height }}>
      <div ref={el} className="absolute inset-0" />
      {!ready && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-50 dark:bg-slate-800 text-sm text-slate-500 px-4 text-center">
          {error || 'Chargement de la carte…'}
        </div>
      )}
    </div>
  );
}
