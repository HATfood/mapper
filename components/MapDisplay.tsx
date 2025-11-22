import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { StoreLocation } from '../types';
import { ExternalLink, Navigation } from 'lucide-react';

// Fix for Leaflet default icons in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapDisplayProps {
  stores: StoreLocation[];
  selectedStoreId: string | null;
}

// Helper component to update map view when selected store changes
const MapUpdater: React.FC<{ center: [number, number] | null }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 15, {
        duration: 1.5
      });
    }
  }, [center, map]);
  return null;
};

// Helper to fit bounds
const BoundsFitter: React.FC<{ stores: StoreLocation[] }> = ({ stores }) => {
  const map = useMap();
  
  useEffect(() => {
    const validStores = stores.filter(s => s.status === 'success' && s.coordinates);
    if (validStores.length > 0) {
        const bounds = L.latLngBounds(validStores.map(s => [s.coordinates!.lat, s.coordinates!.lng]));
        map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [stores.length, map]); // Only refit when list length changes noticeably or on mount

  return null;
};

export const MapDisplay: React.FC<MapDisplayProps> = ({ stores, selectedStoreId }) => {
  const activeStores = stores.filter(s => s.status === 'success' && s.coordinates);
  
  const selectedStore = activeStores.find(s => s.id === selectedStoreId);
  const center: [number, number] | null = selectedStore && selectedStore.coordinates 
    ? [selectedStore.coordinates.lat, selectedStore.coordinates.lng] 
    : null;

  // Default center (approx center of US) if nothing loaded
  const defaultCenter: [number, number] = [39.8283, -98.5795];

  return (
    <div className="h-full w-full relative z-0">
      <MapContainer 
        center={defaultCenter} 
        zoom={4} 
        scrollWheelZoom={true} 
        className="h-full w-full outline-none"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {activeStores.map((store) => (
          <Marker 
            key={store.id} 
            position={[store.coordinates!.lat, store.coordinates!.lng]}
          >
            <Popup className="min-w-[200px]">
              <div className="flex flex-col gap-2">
                <h3 className="font-bold text-gray-800 border-b pb-1">Store Location</h3>
                <p className="text-sm text-gray-600">{store.formattedAddress || store.originalAddress}</p>
                <div className="flex gap-2 mt-1">
                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${store.coordinates!.lat},${store.coordinates!.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 transition-colors"
                  >
                    <Navigation size={12} />
                    Directions
                  </a>
                  {store.mapUrl && (
                    <a 
                      href={store.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs bg-white border border-gray-300 text-gray-700 px-2 py-1 rounded hover:bg-gray-50 transition-colors"
                    >
                      <ExternalLink size={12} />
                      Details
                    </a>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        <MapUpdater center={center} />
        <BoundsFitter stores={stores} />
      </MapContainer>
    </div>
  );
};
