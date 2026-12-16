import { addProtocol, removeProtocol, setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import {
  type ErrorEvent,
  FullscreenControl,
  GeolocateControl,
  Layer,
  type MapLayerMouseEvent,
  Map as MaplibreMap,
  type MapRef,
  NavigationControl,
  ScaleControl,
  Source,
} from 'react-map-gl/maplibre';
import {
  useBaseMap,
  useLayerExcludeFields,
  useLayerNames,
  useLayers,
  useMaplibreMapConf,
  usePopupLayout,
} from '../hooks/app';
import { useErrorStore } from '../hooks/errors';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import MediaQuery from 'react-responsive';
import { toast } from 'react-toastify';
import DeckGLOverlay from './DeckGLOverlay';
import GeocoderControl from './GeocoderControl';
import { Popup, type PopupInfo } from './popup';
import SidebarWidget from './SidebarWidget';

// MapLibre GL JS v6 loads its worker from a file next to the library script.
// With a bundler that path no longer resolves, so point it at the bundled worker.
setWorkerUrl(maplibreWorkerUrl);

export default function Map() {
  const basemap = useBaseMap();
  const { initialViewState, sources, errors, interactiveLayerIds } = useMaplibreMapConf();
  const layers = useLayers();
  const excludeFields = useLayerExcludeFields();
  const layerNames = useLayerNames();
  const popupLayout = usePopupLayout();
  const mapRef = useRef<MapRef>(null);
  const addError = useErrorStore(state => state.addError);
  const [popup, setInfoPopup] = useState<PopupInfo | null>(null);
  const popupRef = useRef(popup);
  popupRef.current = popup;

  const popupLayerIds = useMemo(
    () => new Set(layers.filter(layer => layer.popup !== false).map(layer => layer.id)),
    [layers],
  );

  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // React sibling order alone does not move existing MapLibre layers.
    // Apply the full order before paint, including unchanged neighbor pairs.
    for (const source of sources) {
      const id = source.children.id as string;
      if (map.getLayer(id)) map.moveLayer(id);
    }
  }, [sources]);

  // Display layer conversion errors
  useEffect(() => {
    for (const error of errors) {
      addError(error);
    }
  }, [errors, addError]);

  // Remove features from hidden or popup-disabled layers; close popup if none remain
  useEffect(() => {
    if (!popupRef.current) return;
    const visibleFeatures = popupRef.current.features.filter(f => f.layer?.id && popupLayerIds.has(f.layer.id));
    if (visibleFeatures.length === 0) {
      setInfoPopup(null);
    } else if (visibleFeatures.length !== popupRef.current.features.length) {
      setInfoPopup({ ...popupRef.current, features: visibleFeatures });
    }
  }, [popupLayerIds]);

  useEffect(() => {
    const protocol = new Protocol();
    addProtocol('pmtiles', protocol.tile);
    return () => {
      removeProtocol('pmtiles');
    };
  }, []);

  const onClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const {
        features,
        lngLat: { lat, lng },
      } = event;

      const popupFeatures = features?.filter(feature => feature.layer?.id && popupLayerIds.has(feature.layer.id));
      if (popupFeatures && popupFeatures.length > 0) {
        setInfoPopup({ features: popupFeatures, lat, lng, onClose: () => setInfoPopup(null) });
      } else {
        setInfoPopup(null);
      }
    },
    [popupLayerIds],
  );

  const onMapError = useCallback((event: ErrorEvent) => {
    const message = event.error?.message ?? 'Unknown map error';
    toast.error(`Map error: ${message}`);
    console.error('MapLibre error event:', event);
  }, []);

  return (
    <MaplibreMap
      ref={mapRef}
      mapStyle={basemap}
      initialViewState={initialViewState}
      onClick={onClick}
      onError={onMapError}
      interactiveLayerIds={interactiveLayerIds}
    >
      <GeocoderControl position="top-left" />
      <NavigationControl position="top-right" />
      <GeolocateControl position="top-right" />
      <FullscreenControl position="top-right" />
      <MediaQuery maxWidth={700}>
        <SidebarWidget position="top-right" />
      </MediaQuery>
      <ScaleControl />
      {sources.map(({ id, label, children: { key, ...children }, ...props }) => (
        <Source key={id} id={id} {...props}>
          <Layer key={key as string} {...children} />
          {label && <Layer key={label.id} {...label} />}
        </Source>
      ))}
      <DeckGLOverlay layers={layers} />
      {popup && <Popup {...popup} excludeFields={excludeFields} layerNames={layerNames} layout={popupLayout} />}
    </MaplibreMap>
  );
}
