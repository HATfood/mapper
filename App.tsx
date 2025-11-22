import React, { useState, useCallback } from 'react';
import { InputPanel } from './components/InputPanel';
import { MapDisplay } from './components/MapDisplay';
import { geocodeAddress } from './services/geminiService';
import { StoreLocation } from './types';

// Helper for generating IDs with fallback for environments where crypto is limited
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for non-secure contexts
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

const App: React.FC = () => {
  const [stores, setStores] = useState<StoreLocation[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAddAddresses = async (addresses: string[]) => {
    const newStores: StoreLocation[] = addresses.map(addr => ({
      id: generateId(),
      originalAddress: addr,
      status: 'idle'
    }));

    setStores(prev => [...prev, ...newStores]);
    setIsProcessing(true);

    // Process sequentially to avoid rate limits if any, or use Promise.all with concurrency control
    // For simplicity and better UX feedback, we'll do it in small batches or one by one
    for (const store of newStores) {
      setStores(prev => prev.map(s => s.id === store.id ? { ...s, status: 'loading' } : s));

      try {
        const result = await geocodeAddress(store.originalAddress);
        setStores(prev => prev.map(s => s.id === store.id ? { 
          ...s, 
          status: 'success',
          formattedAddress: result.formattedAddress,
          coordinates: { lat: result.lat, lng: result.lng },
          mapUrl: result.mapUrl
        } : s));
      } catch (err) {
        console.error(`Failed to geocode ${store.originalAddress}`, err);
        setStores(prev => prev.map(s => s.id === store.id ? { 
          ...s, 
          status: 'error',
          errorMsg: "Could not locate address"
        } : s));
      }
    }
    setIsProcessing(false);
  };

  const handleRemoveStore = useCallback((id: string) => {
    setStores(prev => prev.filter(s => s.id !== id));
    if (selectedStoreId === id) setSelectedStoreId(null);
  }, [selectedStoreId]);

  const handleClearAll = useCallback(() => {
    setStores([]);
    setSelectedStoreId(null);
  }, []);

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen overflow-hidden bg-gray-100">
      {/* Mobile View: Toggle Logic could be added here, for now stacked on mobile, side-by-side on desktop */}
      <div className="h-1/2 md:h-full md:w-96 z-20 flex-shrink-0">
        <InputPanel 
          stores={stores}
          onAddAddresses={handleAddAddresses}
          onSelectStore={setSelectedStoreId}
          onRemoveStore={handleRemoveStore}
          onClearAll={handleClearAll}
          selectedStoreId={selectedStoreId}
          isProcessing={isProcessing}
        />
      </div>
      
      <div className="flex-1 h-1/2 md:h-full relative">
        <MapDisplay stores={stores} selectedStoreId={selectedStoreId} />
      </div>
    </div>
  );
};

export default App;