// La carte : MapLibre, style YallaYum, épingles HTML regroupées par zoom.
//
// - les épingles montrent exactement les résultats de la dernière recherche ;
// - la carte centrée dans le carrousel devient une épingle-photo, jamais
//   avalée par une grappe ;
// - bouger la carte ne relance rien : on propose « Chercher ici » ;
// - tous les vols partagent la même courbe (src/app/motion.ts).

import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Supercluster from 'supercluster';
import { useEffect, useRef, useState } from 'react';
import { photoUrl } from '../../data/photos';
import type { Ranked } from '../../domain/ranking';
import { cuisine } from '../../domain/taxonomy';
import type { BBox, LatLng } from '../../domain/types';
import { resolveSources } from '../../map/source';
import { buildStyle, DAY, NIGHT, type MapSources } from '../../map/style';
import { flight, flightDuration } from '../motion';
import { iconPath } from '../ui/Icon';

export interface Pad {
  top: number;
  bottom: number;
  left: number;
}

interface Props {
  results: Ranked[];
  selectedId?: string;
  user?: { position: LatLng; simulated?: boolean };
  camera?: { bbox?: BBox; center?: LatLng; zoom?: number; nonce: number };
  initialArea: BBox;
  pad: Pad;
  dark: boolean;
  still: boolean;
  onSelect: (id: string) => void;
  onUserMove: (bbox: BBox) => void;
  onStatus: (s: 'ready' | 'failed') => void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function MapView(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | undefined>(undefined);
  const sources = useRef<MapSources | undefined>(undefined);
  const index = useRef<Supercluster<{ id: string }> | undefined>(undefined);
  const markers = useRef(new Map<string, maplibregl.Marker>());
  const me = useRef<maplibregl.Marker | undefined>(undefined);
  const live = useRef(props);
  live.current = props;
  const [loaded, setLoaded] = useState(false);

  const padding = () => {
    const { top, bottom, left } = live.current.pad;
    return { top: top + 24, bottom: bottom + 28, left: left + 32, right: 32 };
  };

  useEffect(() => {
    let cancelled = false;
    let timeout = 0;
    (async () => {
      try {
        const resolved = await resolveSources(maplibregl);
        if (cancelled || !container.current) return;
        sources.current = resolved.sources;
        const map = new maplibregl.Map({
          container: container.current,
          style: buildStyle(live.current.dark ? NIGHT : DAY, resolved.sources),
          bounds: live.current.initialArea,
          fitBoundsOptions: { padding: padding() },
          attributionControl: false,
          minZoom: 4,
          maxZoom: 18,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          fadeDuration: 150,
        });
        map.touchZoomRotate.disableRotation();
        // Attribution OpenStreetMap obligatoire, repliée derrière son « i ».
        map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-right');
        mapRef.current = map;
        if (import.meta.env.DEV) (window as unknown as { __yyMap: unknown }).__yyMap = map;
        timeout = window.setTimeout(() => !map.loaded() && live.current.onStatus('failed'), 15_000);
        map.on('load', () => {
          clearTimeout(timeout);
          container.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
          setLoaded(true);
          live.current.onStatus('ready');
        });
        map.on('moveend', (e: { originalEvent?: Event }) => {
          if (e.originalEvent) live.current.onUserMove(visibleBBox(map));
        });
        let frame = 0;
        map.on('move', () => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(draw);
        });
      } catch {
        live.current.onStatus('failed');
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      markers.current.clear();
      mapRef.current?.remove();
      mapRef.current = undefined;
    };
  }, []);

  function visibleBBox(map: maplibregl.Map): BBox {
    const c = map.getContainer();
    const { top, bottom, left } = live.current.pad;
    const nw = map.unproject([left, Math.min(top, c.clientHeight / 2)]);
    const se = map.unproject([c.clientWidth, Math.max(c.clientHeight - bottom, c.clientHeight / 2)]);
    return [nw.lng, se.lat, se.lng, nw.lat];
  }

  function fly(center: [number, number], zoom?: number) {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getContainer();
    const p = map.project(center);
    const { top, bottom, left } = live.current.pad;
    const target = { x: left + (c.clientWidth - left) / 2, y: top + (c.clientHeight - top - bottom) / 2 };
    const pixels = Math.hypot(p.x - target.x, p.y - target.y) + Math.abs((zoom ?? map.getZoom()) - map.getZoom()) * 160;
    map.easeTo({ center, zoom: zoom ?? map.getZoom(), padding: { top, bottom, left, right: 0 }, easing: flight, duration: live.current.still ? 0 : flightDuration(pixels) });
  }

  function mount(key: string, wanted: Set<string>, at: [number, number], make: () => HTMLElement) {
    wanted.add(key);
    const map = mapRef.current!;
    if (!markers.current.has(key)) markers.current.set(key, new maplibregl.Marker({ element: make() }).setLngLat(at).addTo(map));
  }

  function draw() {
    const map = mapRef.current;
    if (!map || !index.current) return;
    const p = live.current;
    const b = map.getBounds();
    const zoom = Math.floor(map.getZoom());
    const byId = new Map(p.results.map((r) => [r.restaurant.id, r]));
    const wanted = new Set<string>();

    for (const f of index.current.getClusters([b.getWest() - 0.01, b.getSouth() - 0.01, b.getEast() + 0.01, b.getNorth() + 0.01], zoom)) {
      const at = f.geometry.coordinates as [number, number];
      const props = f.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; id?: string };
      if (props.cluster) {
        mount(`c-${props.cluster_id}-${props.point_count}-${zoom}`, wanted, at, () => {
          const el = document.createElement('div');
          el.className = 'mk';
          el.innerHTML = `<button type="button" class="cluster" data-size="${props.point_count! > 9 ? 'l' : 's'}" aria-label="${props.point_count} adresses ici, zoomer">${props.point_count}</button>`;
          el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            fly(at, Math.min(index.current!.getClusterExpansionZoom(props.cluster_id!) + 0.2, 17));
          });
          return el;
        });
      } else if (props.id) {
        const r = byId.get(props.id);
        if (!r) continue;
        const closed = r.open.state === 'closed';
        mount(`p-${props.id}-${closed}`, wanted, at, () => {
          const el = document.createElement('div');
          el.className = 'mk';
          el.innerHTML = `<button type="button" class="pin" ${closed ? 'data-closed' : ''} aria-label="${esc(r.restaurant.name)}${closed ? ', fermé' : ''}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath(cuisine(r.restaurant.cuisines[0])?.icon ?? 'plate')}"/></svg></button>`;
          el.addEventListener('click', (ev) => {
            ev.stopPropagation();
            live.current.onSelect(props.id!);
          });
          return el;
        });
      }
    }

    const sel = p.selectedId ? byId.get(p.selectedId) : undefined;
    if (sel) {
      const { lng, lat } = sel.restaurant.location;
      mount(`s-${sel.restaurant.id}`, wanted, [lng, lat], () => {
        const el = document.createElement('div');
        el.className = 'mk is-selected';
        const src = sel.restaurant.media[0]?.src;
        el.innerHTML = `<div class="pin-photo" role="img" aria-label="Sélection : ${esc(sel.restaurant.name)}"><span>${src ? `<img src="${photoUrl(src, 480)}" alt="">` : ''}</span></div>`;
        return el;
      });
    }

    for (const [key, m] of markers.current) {
      if (wanted.has(key)) continue;
      m.remove();
      markers.current.delete(key);
    }
  }

  // Index des grappes, reconstruit à chaque réponse ou sélection.
  useEffect(() => {
    const next = new Supercluster<{ id: string }>({ radius: 46, maxZoom: 16, minPoints: 3 });
    next.load(
      props.results
        .filter((r) => r.restaurant.id !== props.selectedId)
        .map((r) => ({ type: 'Feature' as const, properties: { id: r.restaurant.id }, geometry: { type: 'Point' as const, coordinates: [r.restaurant.location.lng, r.restaurant.location.lat] } })),
    );
    index.current = next;
    if (loaded) draw();
  }, [props.results, props.selectedId, loaded]);

  // La sélection vient souvent du carrousel : la garder dans la zone visible.
  useEffect(() => {
    const map = mapRef.current;
    const r = props.results.find((x) => x.restaurant.id === props.selectedId);
    if (!map || !loaded || !r) return;
    const pt = map.project([r.restaurant.location.lng, r.restaurant.location.lat]);
    const c = map.getContainer();
    const { top, bottom, left } = props.pad;
    const inside = pt.x > left + 44 && pt.x < c.clientWidth - 44 && pt.y > top + 48 && pt.y < c.clientHeight - bottom - 20;
    if (!inside) fly([r.restaurant.location.lng, r.restaurant.location.lat]);
  }, [props.selectedId, loaded]);

  // Cadrages demandés : ville choisie, position, envie reportée sur la carte.
  useEffect(() => {
    const map = mapRef.current;
    const cam = props.camera;
    if (!map || !loaded || !cam) return;
    if (cam.bbox) map.fitBounds(cam.bbox, { padding: padding(), duration: props.still ? 0 : 900, easing: flight, maxZoom: 15.5 });
    else if (cam.center) fly([cam.center.lng, cam.center.lat], cam.zoom ?? 15);
  }, [props.camera?.nonce, loaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    if (!props.user) {
      me.current?.remove();
      me.current = undefined;
      return;
    }
    const at: [number, number] = [props.user.position.lng, props.user.position.lat];
    if (me.current) return void me.current.setLngLat(at);
    const el = document.createElement('div');
    el.className = 'me';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', props.user.simulated ? 'Ta position (simulée)' : 'Ta position');
    me.current = new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map);
  }, [props.user?.position.lat, props.user?.position.lng, loaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && loaded && sources.current) map.setStyle(buildStyle(props.dark ? NIGHT : DAY, sources.current));
  }, [props.dark, loaded]);

  // MapLibre impose « position: relative » à son conteneur : la position reste en ligne.
  return <div ref={container} className="map" style={{ position: 'absolute', inset: 0 }} role="application" aria-label="Carte des restaurants" />;
}
