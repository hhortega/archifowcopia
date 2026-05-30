import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Icon from '../../../components/AppIcon';

// Fix Leaflet default marker icon issue with Vite/webpack
delete L?.Icon?.Default?.prototype?._getIconUrl;
L?.Icon?.Default?.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e?.latlng);
    },
  });
  return null;
}

function MapFlyTo({ position, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map?.flyTo([position?.lat, position?.lng], zoom || 14, { duration: 1.2 });
    }
  }, [position, zoom, map]);
  return null;
}

const MapPickerModal = ({ isOpen, onClose, onConfirm, initialLat, initialLng }) => {
  const defaultCenter = [23.6345, -102.5528]; // Center of Mexico
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [locationInfo, setLocationInfo] = useState(null);
  const [isLoadingGeo, setIsLoadingGeo] = useState(false);
  const [geoError, setGeoError] = useState(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [flyToPosition, setFlyToPosition] = useState(null);
  const searchTimeoutRef = useRef(null);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      if (initialLat && initialLng) {
        const pos = { lat: parseFloat(initialLat), lng: parseFloat(initialLng) };
        setSelectedPosition(pos);
        fetchReverseGeocode(pos);
      } else {
        setSelectedPosition(null);
        setLocationInfo(null);
        setGeoError(null);
        setSearchQuery('');
        setSearchResults([]);
        setShowResults(false);
        setFlyToPosition(null);
      }
    }
  }, [isOpen, initialLat, initialLng]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef?.current && !searchContainerRef?.current?.contains(e?.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchReverseGeocode = useCallback(async (latlng) => {
    setIsLoadingGeo(true);
    setGeoError(null);
    setLocationInfo(null);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latlng?.lat}&lon=${latlng?.lng}&accept-language=es`,
        { headers: { 'Accept-Language': 'es' } }
      );
      if (!response?.ok) throw new Error('Error al obtener datos de ubicación');
      const data = await response?.json();
      const addr = data?.address || {};
      setLocationInfo({
        city: addr?.city || addr?.town || addr?.village || addr?.municipality || addr?.county || '',
        state: addr?.state || '',
        postalCode: addr?.postcode || '',
        lat: latlng?.lat?.toFixed(6),
        lng: latlng?.lng?.toFixed(6),
        displayName: [addr?.road, addr?.house_number]?.filter(Boolean)?.join(' ') || '',});
    } catch (err) {
      setGeoError('No se pudo obtener la información de la ubicación. Intente de nuevo.');
    } finally {
      setIsLoadingGeo(false);
    }
  }, []);

  const handleMapClick = useCallback((latlng) => {
    setSelectedPosition(latlng);
    fetchReverseGeocode(latlng);
  }, [fetchReverseGeocode]);

  const handleSearchChange = (e) => {
    const value = e?.target?.value;
    setSearchQuery(value);
    setShowResults(false);
    setSearchResults([]);

    if (searchTimeoutRef?.current) clearTimeout(searchTimeoutRef?.current);

    if (value?.trim()?.length < 3) return;

    searchTimeoutRef.current = setTimeout(() => {
      performSearch(value?.trim());
    }, 500);
  };

  const performSearch = async (query) => {
    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=5&accept-language=es&countrycodes=mx`,
        { headers: { 'Accept-Language': 'es' } }
      );
      if (!response?.ok) throw new Error('Error en búsqueda');
      const data = await response?.json();
      setSearchResults(data || []);
      setShowResults(true);
    } catch (err) {
      setSearchResults([]);
      setShowResults(false);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchResultSelect = (result) => {
    const pos = { lat: parseFloat(result?.lat), lng: parseFloat(result?.lon) };
    setSelectedPosition(pos);
    setFlyToPosition(pos);
    setSearchQuery(result?.display_name);
    setShowResults(false);
    setSearchResults([]);
    fetchReverseGeocode(pos);
  };

  const handleSearchKeyDown = (e) => {
    if (e?.key === 'Enter' && searchQuery?.trim()?.length >= 3) {
      if (searchTimeoutRef?.current) clearTimeout(searchTimeoutRef?.current);
      performSearch(searchQuery?.trim());
    }
    if (e?.key === 'Escape') {
      setShowResults(false);
    }
  };

  const handleConfirm = () => {
    if (selectedPosition && locationInfo) {
      onConfirm({
        city: locationInfo?.city,
        state: locationInfo?.state,
        postalCode: locationInfo?.postalCode,
        latitude: locationInfo?.lat,
        longitude: locationInfo?.lng,
        direccion: locationInfo?.displayName || '',
      });
      onClose();
    }
  };

  if (!isOpen) return null;

  const mapCenter = selectedPosition
    ? [selectedPosition?.lat, selectedPosition?.lng]
    : defaultCenter;
  const mapZoom = selectedPosition ? 14 : 5;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-60"
        onClick={onClose}
      />
      {/* Modal */}
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-3xl flex flex-col h-[90vh]" >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Icon name="MapPin" size={20} className="text-primary" />
            <h3 className="text-lg font-heading font-semibold text-foreground">
              Seleccionar Ubicación en Mapa
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            <Icon name="X" size={20} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-5 py-3 border-b border-border bg-background" ref={searchContainerRef}>
          <div className="relative">
            <div className="flex items-center gap-2 border border-border rounded-lg px-3 py-2 bg-muted bg-opacity-40 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all">
              <Icon name="Search" size={16} className="text-muted-foreground flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                placeholder="Buscar dirección, colonia, ciudad..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none"
              />
              {isSearching && (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin flex-shrink-0" />
              )}
              {searchQuery && !isSearching && (
                <button
                  onClick={() => { setSearchQuery(''); setSearchResults([]); setShowResults(false); }}
                  className="text-muted-foreground hover:text-foreground flex-shrink-0"
                >
                  <Icon name="X" size={14} />
                </button>
              )}
            </div>

            {/* Search Results Dropdown */}
            {showResults && searchResults?.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-xl z-20 overflow-hidden">
                {searchResults?.map((result, index) => (
                  <button
                    key={result?.place_id || index}
                    onClick={() => handleSearchResultSelect(result)}
                    className="w-full text-left px-3 py-2.5 hover:bg-muted transition-colors flex items-start gap-2.5 border-b border-border last:border-b-0"
                  >
                    <Icon name="MapPin" size={14} className="text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-foreground line-clamp-2 leading-snug">{result?.display_name}</span>
                  </button>
                ))}
              </div>
            )}

            {showResults && searchResults?.length === 0 && !isSearching && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-xl z-20 px-3 py-3">
                <p className="text-sm text-muted-foreground text-center">No se encontraron resultados</p>
              </div>
            )}
          </div>
        </div>

        {/* Instruction */}
        <div className="px-5 py-2 bg-primary bg-opacity-5 border-b border-border">
          <p className="text-sm text-white flex items-center gap-1.5">
            <Icon name="Info" size={14} className="text-white flex-shrink-0" />
            Busca una dirección arriba o haz clic en el mapa para seleccionar la ubicación del proyecto.
          </p>
        </div>
        <div className="flex-1 overflow-y-auto">
        {/* Map */}
        <div className="flex-1 relative" style={{ minHeight: '320px' }}>
          <MapContainer
            key={isOpen ? 'open' : 'closed'}
            center={mapCenter}
            zoom={mapZoom}
            style={{ height: '100%', width: '100%', minHeight: '320px' }}
            className="z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onLocationSelect={handleMapClick} />
            {flyToPosition && <MapFlyTo position={flyToPosition} zoom={15} />}
            {selectedPosition && (
              <Marker position={[selectedPosition?.lat, selectedPosition?.lng]} />
            )}
          </MapContainer>

          {/* Loading overlay */}
          {isLoadingGeo && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-background border border-border rounded-lg px-4 py-2 shadow-lg flex items-center gap-2 z-10">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-foreground">Obteniendo información...</span>
            </div>
          )}
        </div>
        
        
        {/* Location Info Panel */}
        <div className="px-5 py-4 border-t border-border bg-muted bg-opacity-30">

          {geoError && (
            <div className="flex items-center gap-2 text-error text-sm mb-3 p-2 bg-error bg-opacity-10 rounded-lg">
              <Icon name="AlertCircle" size={16} />
              <span>{geoError}</span>
            </div>
          )}

          {locationInfo && !isLoadingGeo && (
            <div className="mb-3">
              <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">Información de la ubicación seleccionada</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="bg-background rounded-lg p-2.5 border border-border">
                  <p className="text-xs text-muted-foreground">Ciudad</p>
                  <p className="text-sm font-medium text-foreground truncate">{locationInfo?.city || '—'}</p>
                </div>
                <div className="bg-background rounded-lg p-2.5 border border-border">
                  <p className="text-xs text-muted-foreground">Estado</p>
                  <p className="text-sm font-medium text-foreground truncate">{locationInfo?.state || '—'}</p>
                </div>
                <div className="bg-background rounded-lg p-2.5 border border-border">
                  <p className="text-xs text-muted-foreground">Código Postal</p>
                  <p className="text-sm font-medium text-foreground">{locationInfo?.postalCode || '—'}</p>
                </div>
                <div className="bg-background rounded-lg p-2.5 border border-border">
                  <p className="text-xs text-muted-foreground">Latitud</p>
                  <p className="text-sm font-medium text-foreground font-mono">{locationInfo?.lat}</p>
                </div>
                <div className="bg-background rounded-lg p-2.5 border border-border">
                  <p className="text-xs text-muted-foreground">Longitud</p>
                  <p className="text-sm font-medium text-foreground font-mono">{locationInfo?.lng}</p>
                </div>
              </div>
              {locationInfo?.displayName && (
                <div className="mt-2 bg-background rounded-lg p-2.5 border border-border">
                  <p className="text-xs text-muted-foreground">Dirección completa</p>
                  <p className="text-sm font-medium text-foreground leading-snug">{locationInfo?.displayName}</p>
                </div>
              )}
            </div>
          )}

          {!locationInfo && !isLoadingGeo && !geoError && (
            <p className="text-sm text-muted-foreground text-center py-1">
              Ninguna ubicación seleccionada. Busca una dirección o haz clic en el mapa.
            </p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 mt-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-muted transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selectedPosition || !locationInfo || isLoadingGeo}
              className="px-5 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Icon name="Check" size={16} />
              Confirmar Ubicación
            </button>
          </div>
                    </div>
        </div>
      </div>
    </div>
  );
};

export default MapPickerModal;
