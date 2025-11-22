export interface StoreLocation {
  id: string;
  originalAddress: string;
  formattedAddress?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  status: 'idle' | 'loading' | 'success' | 'error';
  errorMsg?: string;
  mapUrl?: string;
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
  mapUrl?: string;
}
