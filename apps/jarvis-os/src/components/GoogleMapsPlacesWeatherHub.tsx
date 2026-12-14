// Source: Google Maps Platform Code Assist
/// <reference types="google.maps" />
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMapsLibrary,
  MapCameraChangedEvent
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Search,
  Compass,
  CloudSun,
  Wind,
  Droplets,
  Thermometer,
  Eye,
  Gauge,
  Camera,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Navigation,
  Accessibility,
  CreditCard,
  Car,
  Zap,
  Fuel,
  RefreshCw,
  Info,
  Flower2,
  Sun,
  Mountain,
  Route,
  Palette,
  Plus,
  Trash2
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

export interface PollenForecastDay {
  date: { year: number; month: number; day: number };
  pollenTypeInfo?: Array<{
    code: string;
    displayName: string;
    inSeason?: boolean;
    indexInfo?: {
      code: string;
      displayName: string;
      value: number;
      category: string;
      indexDescription?: string;
    };
    healthRecommendations?: string[];
  }>;
  plantInfo?: Array<{
    code: string;
    displayName: string;
    inSeason?: boolean;
    indexInfo?: {
      code: string;
      displayName: string;
      value: number;
      category: string;
    };
    plantDescription?: {
      type?: string;
      family?: string;
      season?: string;
      crossReaction?: string;
    };
  }>;
}

export interface EarthAnalyticsData {
  coordinates: { latitude: number; longitude: number };
  elevationMeters: number | null;
  solarFlux: {
    shortwaveRadiationWm2: number | null;
    directNormalIrradianceWm2: number | null;
    diffuseRadiationWm2: number | null;
    estimatedAnnualPvYieldKwhPerKwp: number | null;
  };
  landSurface: {
    soilTemperature0cmCelsius: number | null;
    soilMoistureM3M3: number | null;
    vaporPressureDeficitKpa: number | null;
    ndviProxyIndex: number | null;
  };
  timestamp: string;
}

export interface RouteStop {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  sequenceNumber?: number;
  legDistanceKm?: number;
  legDurationMinutes?: number;
}

export interface WeatherCurrentConditions {
  currentTime: string;
  timeZone?: { id: string };
  isDaytime?: boolean;
  weatherCondition?: {
    iconBaseUri?: string;
    description?: { text: string; languageCode?: string };
    type?: string;
  };
  temperature?: { degrees: number; unit: string };
  feelsLikeTemperature?: { degrees: number; unit: string };
  dewPoint?: { degrees: number; unit: string };
  heatIndex?: { degrees: number; unit: string };
  windChill?: { degrees: number; unit: string };
  relativeHumidity?: number;
  uvIndex?: number;
  precipitation?: {
    probability?: { percent: number; type: string };
    qpf?: { quantity: number; unit: string };
  };
  thunderstormProbability?: number;
  airPressure?: { meanSeaLevelMillibars: number };
  wind?: {
    direction?: { degrees: number; cardinal: string };
    speed?: { value: number; unit: string };
    gust?: { value: number; unit: string };
  };
  visibility?: { distance: number; unit: string };
  cloudCover?: number;
  currentConditionsHistory?: {
    temperatureChange?: { degrees: number; unit: string };
    maxTemperature?: { degrees: number; unit: string };
    minTemperature?: { degrees: number; unit: string };
    qpf?: { quantity: number; unit: string };
  };
}

export interface PlaceNewRecord {
  id: string;
  displayName?: { text: string; languageCode?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude: number; longitude: number };
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  types?: string[];
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  businessStatus?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[]; openNow?: boolean };
  regularSecondaryOpeningHours?: Array<{
    secondaryHoursType?: string;
    weekdayDescriptions?: string[];
  }>;
  paymentOptions?: {
    acceptsCreditCards?: boolean;
    acceptsDebitCards?: boolean;
    acceptsCashOnly?: boolean;
    acceptsNfc?: boolean;
  };
  parkingOptions?: {
    freeParkingLot?: boolean;
    paidParkingLot?: boolean;
    freeStreetParking?: boolean;
    valetParking?: boolean;
    freeGarageParking?: boolean;
    paidGarageParking?: boolean;
  };
  subDestinations?: Array<{ id: string; name?: string }>;
  fuelOptions?: {
    fuelPrices?: Array<{
      type: string;
      price?: { units?: string; nanos?: number; currencyCode?: string };
    }>;
  };
  evChargeOptions?: {
    connectorCount?: number;
    connectorAggregation?: Array<{
      type?: string;
      maxChargeRateKw?: number;
      count?: number;
      availableCount?: number;
    }>;
  };
  entrances?: Array<{ location?: { latitude: number; longitude: number } }>;
  navigationPoints?: Array<{
    location?: { latitude: number; longitude: number };
    travelModes?: string[];
  }>;
  accessibilityOptions?: {
    wheelchairAccessibleParking?: boolean;
    wheelchairAccessibleEntrance?: boolean;
    wheelchairAccessibleRestroom?: boolean;
    wheelchairAccessibleSeating?: boolean;
  };
  outdoorSeating?: boolean;
  liveMusic?: boolean;
  menuForChildren?: boolean;
  servesCocktails?: boolean;
  servesDessert?: boolean;
  servesCoffee?: boolean;
  goodForChildren?: boolean;
  allowsDogs?: boolean;
  restroom?: boolean;
  goodForGroups?: boolean;
  goodForWatchingSports?: boolean;
  generativeSummary?: {
    overview?: { text: string };
    disclaimerText?: { text: string };
  };
  reviewSummary?: {
    text?: { text: string };
    disclosureText?: { text: string };
  };
  neighborhoodSummary?: {
    overview?: { content?: { text: string } };
    description?: { content?: { text: string } };
  };
  photos?: Array<{
    name: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: Array<{ displayName?: string; uri?: string }>;
  }>;
  googleMapsUri?: string;
  googleMapsLinks?: {
    placeUri?: string;
    directionsUri?: string;
    reviewsUri?: string;
    writeAReviewUri?: string;
    photosUri?: string;
  };
  websiteUri?: string;
  nationalPhoneNumber?: string;
}

interface AutocompletePredictionItem {
  placeId: string;
  mainText: string;
  secondaryText: string;
  types: string[];
  jsSuggestion?: google.maps.places.AutocompleteSuggestion;
}

// Reusable Zero-Legacy Autocomplete Hook inside APIProvider context
const PlacesSdkAutocompleteController: React.FC<{
  inputString: string;
  sessionTokenStr: string;
  onSuggestionsReady: (items: AutocompletePredictionItem[]) => void;
}> = ({ inputString, onSuggestionsReady }) => {
  const placesLib = useMapsLibrary('places');
  const sdkSessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    if (!inputString.trim()) {
      onSuggestionsReady([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sdkSessionTokenRef.current) {
      sdkSessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: inputString,
      sessionToken: sdkSessionTokenRef.current
    })
      .then((res: { suggestions: google.maps.places.AutocompleteSuggestion[] }) => {
        if (cancelled) return;
        const mapped: AutocompletePredictionItem[] = (res.suggestions || [])
          .filter((s: google.maps.places.AutocompleteSuggestion) => Boolean(s.placePrediction))
          .map((s: google.maps.places.AutocompleteSuggestion) => {
            const pred = s.placePrediction!;
            return {
              placeId: pred.placeId,
              mainText: pred.mainText?.text || pred.text?.text || pred.placeId,
              secondaryText: pred.secondaryText?.text || '',
              types: pred.types || [],
              jsSuggestion: s
            };
          });
        onSuggestionsReady(mapped);
      })
      .catch((err: unknown) => {
        const msg = String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, inputString, onSuggestionsReady]);

  return null;
};

export const GoogleMapsPlacesWeatherHub: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>(
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || ''
  );
  const [configLoaded, setConfigLoaded] = useState<boolean>(false);

  // Map Camera & Location Coordinates (Default: Mountain View, CA from docs example or Dubai UAE)
  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: 37.422,
    lng: -122.0841,
    label: 'Mountain View, CA (37.4220, -122.0841)'
  });
  const [zoom, setZoom] = useState<number>(13);

  // Free-Tier / FieldMask SKU Cost Guard ('ESSENTIALS' = Free IDs/Location Tier, 'FULL' = All New Fields + AI Summaries)
  const [fieldMaskTier, setFieldMaskTier] = useState<'ESSENTIALS' | 'FULL'>('FULL');

  // Weather API (currentConditions:lookup) State
  const [unitsSystem, setUnitsSystem] = useState<'METRIC' | 'IMPERIAL'>('METRIC');
  const [weatherData, setWeatherData] = useState<WeatherCurrentConditions | null>(null);
  const [weatherSource, setWeatherSource] = useState<string>('');
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Places API (New) State
  const [activeSearchTab, setActiveSearchTab] = useState<'text' | 'nearby' | 'details'>('text');
  const [textQuery, setTextQuery] = useState<string>('Spicy Vegetarian Food in Sydney, Australia');
  const [nearbyTypes, setNearbyTypes] = useState<string[]>(['restaurant', 'cafe']);
  const [nearbyRadiusMeters, setNearbyRadiusMeters] = useState<number>(3000);
  const [placeIdInput, setPlaceIdInput] = useState<string>('');
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(false);

  // Autocomplete (New) with Session Token
  const [autocompleteInput, setAutocompleteInput] = useState<string>('');
  const [sessionToken, setSessionToken] = useState<string>(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `session-${Date.now()}`
  );
  const [predictions, setPredictions] = useState<AutocompletePredictionItem[]>([]);

  // Search Results & Selected Place Details
  const [placesResults, setPlacesResults] = useState<PlaceNewRecord[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceNewRecord | null>(null);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState<boolean>(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  // Place Photos (New) State
  const [photoMaxWidthPx, setPhotoMaxWidthPx] = useState<number>(600);
  const [resolvedPhotoUrl, setResolvedPhotoUrl] = useState<string | null>(null);
  const [isLoadingPhoto, setIsLoadingPhoto] = useState<boolean>(false);

  // Pollen API (forecast:lookup + Free Open-Meteo Clone) State
  const [pollenDays, setPollenDays] = useState<PollenForecastDay[]>([]);
  const [pollenSource, setPollenSource] = useState<string>('');
  const [isLoadingPollen, setIsLoadingPollen] = useState<boolean>(false);
  const [selectedPollenDayIdx, setSelectedPollenDayIdx] = useState<number>(0);

  // Earth Engine & Geospatial Analytics State
  const [earthAnalytics, setEarthAnalytics] = useState<EarthAnalyticsData | null>(null);
  const [earthSource, setEarthSource] = useState<string>('');
  const [isLoadingEarth, setIsLoadingEarth] = useState<boolean>(false);

  // Maps Styling Agent & Route Optimization Agent State
  const [mapStylePreset, setMapStylePreset] = useState<
    'CAMEL_SOVEREIGN' | 'HIGH_CONTRAST_BLACK' | 'SATELLITE_HYBRID' | 'TERRAIN_RELIEF'
  >('CAMEL_SOVEREIGN');
  const [routeStops, setRouteStops] = useState<RouteStop[]>([
    {
      id: 'stop-1',
      label: 'Depot: Googleplex HQ, Mountain View',
      latitude: 37.422,
      longitude: -122.0841
    },
    {
      id: 'stop-2',
      label: 'Waypoint A: Palo Alto Research Hub',
      latitude: 37.4419,
      longitude: -122.143
    },
    {
      id: 'stop-3',
      label: 'Waypoint B: Sunnyvale Logistics Center',
      latitude: 37.3688,
      longitude: -122.0363
    },
    {
      id: 'stop-4',
      label: 'Waypoint C: Cupertino Operations Node',
      latitude: 37.323,
      longitude: -122.0322
    }
  ]);
  const [optimizedRoute, setOptimizedRoute] = useState<{
    optimizedStops: RouteStop[];
    totalDistanceKm: number;
    estimatedDurationMinutes: number;
    algorithm: string;
  } | null>(null);
  const [isOptimizingRoute, setIsOptimizingRoute] = useState<boolean>(false);
  const [newStopLabel, setNewStopLabel] = useState<string>('');

  const resetAutocompleteSession = useCallback(() => {
    const nextToken =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setSessionToken(nextToken);
    setPredictions([]);
  }, []);

  // Load API key from backend if not injected at build time
  useEffect(() => {
    fetch('/api/maps/config')
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.apiKey && !apiKey) {
          setApiKey(cfg.apiKey);
        }
        setConfigLoaded(true);
      })
      .catch(() => setConfigLoaded(true));
  }, [apiKey]);

  // Fetch Weather currentConditions:lookup whenever coordinates or unitsSystem change
  const fetchWeatherConditions = useCallback(
    async (lat: number, lng: number, units: 'METRIC' | 'IMPERIAL') => {
      setIsLoadingWeather(true);
      setWeatherError(null);
      try {
        const res = await fetch(
          `/api/maps/weather/current?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&unitsSystem=${units}`
        );
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setWeatherError('Google Maps Weather API quota reached.');
          setIsLoadingWeather(false);
          return;
        }
        const json = await res.json();
        if (!res.ok || json.error) {
          setWeatherError(json?.error?.message || json?.error || 'Unable to load current weather conditions.');
        } else {
          setWeatherData(json.data || null);
          setWeatherSource(json.source || 'GOOGLE_MAPS_WEATHER_API_V1');
        }
      } catch (err: unknown) {
        setWeatherError(err instanceof Error ? err.message : 'Network error loading weather conditions.');
      } finally {
        setIsLoadingWeather(false);
      }
    },
    []
  );

  // Fetch Pollen API forecast:lookup + Earth Analytics whenever coordinates change
  const fetchPollenAndEarthAnalytics = useCallback(async (lat: number, lng: number) => {
    setIsLoadingPollen(true);
    setIsLoadingEarth(true);
    try {
      const [pollenRes, earthRes] = await Promise.all([
        fetch(`/api/maps/pollen?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&days=5`),
        fetch(`/api/maps/earth-analytics?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`)
      ]);

      if (pollenRes.ok) {
        const pJson = await pollenRes.json();
        const daily = Array.isArray(pJson?.data?.dailyInfo) ? pJson.data.dailyInfo : [];
        setPollenDays(daily);
        setPollenSource(pJson?.source || 'OPEN_METEO_POLLEN_AIR_QUALITY_CLONE');
        setSelectedPollenDayIdx(0);
      }

      if (earthRes.ok) {
        const eJson = await earthRes.json();
        setEarthAnalytics(eJson?.data || null);
        setEarthSource(eJson?.source || 'OPEN_METEO_EARTH_ELEVATION_SOLAR_SOIL_CLONE');
      }
    } catch {
      // ignore network error
    } finally {
      setIsLoadingPollen(false);
      setIsLoadingEarth(false);
    }
  }, []);

  const handleRunRouteOptimization = useCallback(async (stopsToOptimize: RouteStop[]) => {
    if (stopsToOptimize.length < 2) return;
    setIsOptimizingRoute(true);
    try {
      const res = await fetch('/api/maps/route-optimization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stops: stopsToOptimize })
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          setOptimizedRoute(json.data);
        }
      }
    } catch {
      // ignore error
    } finally {
      setIsOptimizingRoute(false);
    }
  }, []);

  useEffect(() => {
    fetchWeatherConditions(coords.lat, coords.lng, unitsSystem);
  }, [coords.lat, coords.lng, unitsSystem, fetchWeatherConditions]);

  useEffect(() => {
    fetchPollenAndEarthAnalytics(coords.lat, coords.lng);
  }, [coords.lat, coords.lng, fetchPollenAndEarthAnalytics]);

  useEffect(() => {
    handleRunRouteOptimization(routeStops);
  }, [routeStops, handleRunRouteOptimization]);

  // Resolve first Place Photo (New) whenever selectedPlace or photoMaxWidthPx changes
  useEffect(() => {
    const firstPhotoName = selectedPlace?.photos?.[0]?.name;
    if (!firstPhotoName) {
      setResolvedPhotoUrl(null);
      return;
    }

    let cancelled = false;
    setIsLoadingPhoto(true);
    fetch(
      `/api/maps/places/photo?name=${encodeURIComponent(firstPhotoName)}&maxWidthPx=${photoMaxWidthPx}&maxHeightPx=${Math.round(
        photoMaxWidthPx * 0.66
      )}`
    )
      .then(async (res) => {
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (data?.photoUri) {
          setResolvedPhotoUrl(data.photoUri);
        } else {
          setResolvedPhotoUrl(null);
        }
      })
      .catch(() => {
        if (!cancelled) setResolvedPhotoUrl(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPhoto(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPlace, photoMaxWidthPx]);

  // Fallback REST Autocomplete if JS SDK is still loading
  useEffect(() => {
    if (!autocompleteInput.trim() || apiKey) return;
    const timer = setTimeout(() => {
      fetch('/api/maps/places/autocomplete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: autocompleteInput,
          sessionToken
        })
      })
        .then(async (res) => {
          if (res.status === 429) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            return { suggestions: [] };
          }
          return res.json();
        })
        .then((data) => {
          const items: AutocompletePredictionItem[] = (data?.suggestions || [])
            .filter((s: { placePrediction?: unknown }) => Boolean(s.placePrediction))
            .map((s: {
              placePrediction: {
                placeId: string;
                structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
                text?: { text: string };
                types?: string[];
              };
            }) => ({
              placeId: s.placePrediction.placeId,
              mainText:
                s.placePrediction.structuredFormat?.mainText?.text ||
                s.placePrediction.text?.text ||
                s.placePrediction.placeId,
              secondaryText: s.placePrediction.structuredFormat?.secondaryText?.text || '',
              types: s.placePrediction.types || []
            }));
          setPredictions(items);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [autocompleteInput, sessionToken, apiKey]);

  // Execute Place Details (New) Lookup by Place ID & consume sessionToken
  const handleFetchPlaceDetailsById = async (placeId: string, useSessionToken = false) => {
    const cleanId = placeId.trim();
    if (!cleanId) return;
    jarvisAudio.playSound('blip');
    setIsSearchingPlaces(true);
    setPlacesError(null);

    try {
      const queryParams = new URLSearchParams({
        fieldMaskTier
      });
      if (useSessionToken && sessionToken) {
        queryParams.set('sessionToken', sessionToken);
      }

      const res = await fetch(
        `/api/maps/places/details/${encodeURIComponent(cleanId)}?${queryParams.toString()}`
      );
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setPlacesError('Google Maps Platform Places API quota reached.');
        return;
      }

      const data = await res.json();
      if (!res.ok || data.error) {
        setPlacesError(data?.error?.message || data?.error || 'Place Details (New) request failed.');
        return;
      }

      const placeRecord = data as PlaceNewRecord;
      setSelectedPlace(placeRecord);
      setPlacesResults((prev) => {
        const exists = prev.some((p) => p.id === placeRecord.id);
        return exists ? prev : [placeRecord, ...prev];
      });

      if (placeRecord.location?.latitude && placeRecord.location?.longitude) {
        setCoords({
          lat: placeRecord.location.latitude,
          lng: placeRecord.location.longitude,
          label: placeRecord.displayName?.text || placeRecord.shortFormattedAddress || cleanId
        });
        setZoom(15);
      }

      if (useSessionToken) {
        resetAutocompleteSession();
        setAutocompleteInput('');
      }
    } catch (err: unknown) {
      setPlacesError(err instanceof Error ? err.message : 'Failed to fetch Place Details.');
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  // Execute Text Search (New)
  const handleTextSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!textQuery.trim()) return;
    jarvisAudio.playSound('blip');
    setIsSearchingPlaces(true);
    setPlacesError(null);

    try {
      const res = await fetch('/api/maps/places/search-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          textQuery,
          openNow: openNowOnly ? true : undefined,
          fieldMaskTier
        })
      });

      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setPlacesError('Google Maps Platform Places API quota reached.');
        return;
      }

      const data = await res.json();
      if (!res.ok || data.error) {
        setPlacesError(data?.error?.message || data?.error || 'Text Search (New) failed.');
        return;
      }

      const list: PlaceNewRecord[] = Array.isArray(data?.places) ? data.places : [];
      setPlacesResults(list);
      if (list[0]) {
        setSelectedPlace(list[0]);
        if (list[0].location?.latitude && list[0].location?.longitude) {
          setCoords({
            lat: list[0].location.latitude,
            lng: list[0].location.longitude,
            label: list[0].displayName?.text || textQuery
          });
          setZoom(13);
        }
      }
    } catch (err: unknown) {
      setPlacesError(err instanceof Error ? err.message : 'Text Search (New) error.');
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  // Execute Nearby Search (New)
  const handleNearbySearch = async () => {
    jarvisAudio.playSound('blip');
    setIsSearchingPlaces(true);
    setPlacesError(null);

    try {
      const res = await fetch('/api/maps/places/search-nearby', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: coords.lat,
          longitude: coords.lng,
          radius: nearbyRadiusMeters,
          includedTypes: nearbyTypes,
          fieldMaskTier
        })
      });

      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setPlacesError('Google Maps Platform Places API quota reached.');
        return;
      }

      const data = await res.json();
      if (!res.ok || data.error) {
        setPlacesError(data?.error?.message || data?.error || 'Nearby Search (New) failed.');
        return;
      }

      const list: PlaceNewRecord[] = Array.isArray(data?.places) ? data.places : [];
      setPlacesResults(list);
      if (list[0]) {
        setSelectedPlace(list[0]);
      }
    } catch (err: unknown) {
      setPlacesError(err instanceof Error ? err.message : 'Nearby Search (New) error.');
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  const handleUseBrowserGeolocation = () => {
    jarvisAudio.playSound('blip');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setWeatherError('Browser Geolocation API is not available on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          label: `Live GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        });
        setZoom(14);
      },
      (err) => {
        setWeatherError(`Geolocation permission or lookup failed: ${err.message}`);
      }
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 text-black font-bold">
      {/* Top Header Banner: Places API (New) + Weather API (currentConditions:lookup) */}
      <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD3C3] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#F5EFE6] border border-[#8B5E34] text-xs font-mono">
                GOOGLE MAPS PLATFORM · PLACES API (NEW) + WEATHER API V1
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#FAF6F0] border border-[#C19A6B] text-xs font-mono">
                FREE-TIER &amp; SESSION-TOKEN OPTIMIZED
              </span>
            </div>
            <h2 className="text-xl font-bold text-black tracking-tight mt-2">
              Geospatial Places API (New), AI Summaries &amp; Real-Time Weather Conditions
            </h2>
            <p className="text-xs text-black mt-1 leading-relaxed">
              Integrated command center for <strong>Place Details (New)</strong>,{' '}
              <strong>Place Photos (New)</strong>, <strong>Text Search (New)</strong>,{' '}
              <strong>Nearby Search (New)</strong>, <strong>Autocomplete (New)</strong> with Session Tokens, and{' '}
              <strong>Weather API (currentConditions:lookup)</strong> in Metric &amp; Imperial units.
            </p>
          </div>

          {/* Preset Locations & Free-Tier FieldMask Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCoords({
                  lat: 37.422,
                  lng: -122.0841,
                  label: 'Mountain View, CA (37.4220, -122.0841)'
                });
                setZoom(13);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F5EFE6] border border-[#8B5E34] text-xs font-mono cursor-pointer"
            >
              Mountain View, CA
            </button>
            <button
              type="button"
              onClick={() => {
                setCoords({
                  lat: 25.2048,
                  lng: 55.2708,
                  label: 'Dubai, UAE (25.2048, 55.2708)'
                });
                setZoom(13);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F5EFE6] border border-[#8B5E34] text-xs font-mono cursor-pointer"
            >
              Dubai, UAE
            </button>
            <button
              type="button"
              onClick={() => {
                setCoords({
                  lat: -33.8688,
                  lng: 151.2093,
                  label: 'Sydney, Australia (-33.8688, 151.2093)'
                });
                setZoom(13);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F5EFE6] border border-[#8B5E34] text-xs font-mono cursor-pointer"
            >
              Sydney, AU
            </button>
            <button
              type="button"
              onClick={handleUseBrowserGeolocation}
              className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>My GPS</span>
            </button>
          </div>
        </div>

        {/* EEA Notice & Free-Tier FieldMask Mode Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] text-xs">
          <div className="flex items-start sm:items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>
              <strong>EEA &amp; Free-Tier Governance:</strong> Effective 8 July 2025,{' '}
              <a
                href="https://cloud.google.com/terms/maps-platform/eea?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Google Maps Platform EEA Terms
              </a>{' '}
              apply in the European Economic Area. Switch FieldMask between{' '}
              <strong>Free Essentials (IDs &amp; Location)</strong> and <strong>Full Attributes + AI Summaries</strong>.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono">X-Goog-FieldMask Tier:</span>
            <button
              type="button"
              onClick={() => setFieldMaskTier('ESSENTIALS')}
              className={`px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                fieldMaskTier === 'ESSENTIALS'
                  ? 'bg-[#E6DEC8] border-[#8B5E34]'
                  : 'bg-white border-[#C19A6B]'
              }`}
            >
              FREE ESSENTIALS
            </button>
            <button
              type="button"
              onClick={() => setFieldMaskTier('FULL')}
              className={`px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                fieldMaskTier === 'FULL'
                  ? 'bg-[#E6DEC8] border-[#8B5E34]'
                  : 'bg-white border-[#C19A6B]'
              }`}
            >
              FULL + AI SUMMARIES
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: WEATHER API (currentConditions:lookup) */}
      <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DFD3C3] pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CloudSun className="w-4 h-4" />
              <h3 className="text-base font-bold text-black">
                Weather API · currentConditions:lookup
              </h3>
              <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#C19A6B] text-[10px] font-mono">
                {weatherSource || 'LIVE METEOROLOGICAL FEED'}
              </span>
            </div>
            <p className="text-xs text-black mt-0.5 font-mono">
              Target Coordinates: lat={coords.lat}, lng={coords.lng} ({coords.label})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric / Imperial Toggle */}
            <div className="flex items-center bg-[#FAF6F0] border border-[#C19A6B] rounded-lg p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setUnitsSystem('METRIC')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  unitsSystem === 'METRIC' ? 'bg-[#E6DEC8] border border-[#8B5E34]' : ''
                }`}
              >
                METRIC (°C, km/h, mm)
              </button>
              <button
                type="button"
                onClick={() => setUnitsSystem('IMPERIAL')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  unitsSystem === 'IMPERIAL' ? 'bg-[#E6DEC8] border border-[#8B5E34]' : ''
                }`}
              >
                IMPERIAL (°F, mph, in)
              </button>
            </div>

            <button
              type="button"
              onClick={() => fetchWeatherConditions(coords.lat, coords.lng, unitsSystem)}
              disabled={isLoadingWeather}
              className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin' : ''}`} />
              <span>{isLoadingWeather ? 'Loading...' : 'Refresh Weather'}</span>
            </button>
          </div>
        </div>

        {weatherError && (
          <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#8B5E34] text-xs">
            {weatherError}
          </div>
        )}

        {weatherData ? (
          <div className="space-y-4">
            {/* Primary Weather Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <span className="text-[10px] font-mono uppercase block">Condition &amp; Temp</span>
                <div className="text-lg font-mono mt-1">
                  {weatherData.temperature?.degrees}°{' '}
                  {weatherData.temperature?.unit === 'FAHRENHEIT' ? 'F' : 'C'}
                </div>
                <span className="text-xs block mt-0.5">
                  {weatherData.weatherCondition?.description?.text || weatherData.weatherCondition?.type || 'Clear'}{' '}
                  ({weatherData.isDaytime ? 'Daytime' : 'Night'})
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span>Feels Like / Dew Pt</span>
                  <Thermometer className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm font-mono mt-1">
                  Feels: {weatherData.feelsLikeTemperature?.degrees}°
                </div>
                <span className="text-[11px] font-mono block mt-0.5">
                  Dew Point: {weatherData.dewPoint?.degrees}°
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span>Heat Idx / Wind Chill</span>
                  <Thermometer className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm font-mono mt-1">
                  Heat Idx: {weatherData.heatIndex?.degrees}°
                </div>
                <span className="text-[11px] font-mono block mt-0.5">
                  Wind Chill: {weatherData.windChill?.degrees}°
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span>Humidity &amp; UV Index</span>
                  <Droplets className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm font-mono mt-1">
                  RH: {weatherData.relativeHumidity}% · UV: {weatherData.uvIndex}
                </div>
                <span className="text-[11px] font-mono block mt-0.5">
                  Cloud Cover: {weatherData.cloudCover}%
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span>Wind &amp; Gusts</span>
                  <Wind className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm font-mono mt-1">
                  {weatherData.wind?.speed?.value}{' '}
                  {weatherData.wind?.speed?.unit === 'MILES_PER_HOUR' ? 'mph' : 'km/h'} (Gust{' '}
                  {weatherData.wind?.gust?.value})
                </div>
                <span className="text-[11px] font-mono block mt-0.5">
                  {weatherData.wind?.direction?.degrees}° {weatherData.wind?.direction?.cardinal}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span>Pressure &amp; Visibility</span>
                  <Gauge className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm font-mono mt-1">
                  {weatherData.airPressure?.meanSeaLevelMillibars} mb
                </div>
                <span className="text-[11px] font-mono block mt-0.5">
                  Vis: {weatherData.visibility?.distance}{' '}
                  {weatherData.visibility?.unit === 'MILES' ? 'mi' : 'km'} · T-Storm:{' '}
                  {weatherData.thunderstormProbability}%
                </span>
              </div>
            </div>

            {/* Past 24-Hour Historical Weather Summary (currentConditionsHistory) */}
            <div className="p-3.5 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                <span>24-Hour currentConditionsHistory ({weatherData.timeZone?.id || 'UTC'}):</span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  24h Temp Change: {weatherData.currentConditionsHistory?.temperatureChange?.degrees}°
                </span>
                <span>
                  24h Max: {weatherData.currentConditionsHistory?.maxTemperature?.degrees}°
                </span>
                <span>
                  24h Min: {weatherData.currentConditionsHistory?.minTemperature?.degrees}°
                </span>
                <span>
                  Precipitation: {weatherData.precipitation?.probability?.percent}% (
                  {weatherData.precipitation?.probability?.type || 'RAIN'}) · QPF:{' '}
                  {weatherData.precipitation?.qpf?.quantity}{' '}
                  {weatherData.precipitation?.qpf?.unit}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-xs font-mono">
            {isLoadingWeather ? 'Requesting currentConditions:lookup...' : 'No weather data available.'}
          </div>
        )}
      </div>

      {/* SECTION 2: PLACES API (NEW) SEARCH, AUTOCOMPLETE (SESSION TOKENS) & INTERACTIVE GOOGLE MAP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Autocomplete (New), Text Search (New), Nearby Search (New), Place Details (New) */}
        <div className="lg:col-span-6 clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-4">
          {/* Autocomplete (New) with Session Token */}
          <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase">
                Autocomplete (New) · Session Token Bundled
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[#C19A6B]">
                Token: {sessionToken.slice(0, 12)}...
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={autocompleteInput}
                onChange={(e) => setAutocompleteInput(e.target.value)}
                placeholder="Type to test Autocomplete (New) predictions (e.g., Googleplex, Burj Khalifa)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono focus:outline-none"
              />
            </div>

            {predictions.length > 0 && (
              <ul className="divide-y divide-[#DFD3C3] rounded-lg border border-[#8B5E34] bg-white max-h-48 overflow-y-auto">
                {predictions.map((item) => (
                  <li key={item.placeId}>
                    <button
                      type="button"
                      onClick={() => handleFetchPlaceDetailsById(item.placeId, true)}
                      className="w-full text-left px-3 py-2 hover:bg-[#FAF6F0] flex items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <div>
                        <span className="block">{item.mainText}</span>
                        {item.secondaryText && (
                          <span className="text-[11px] font-mono block">{item.secondaryText}</span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#FAF6F0] border border-[#C19A6B] shrink-0">
                        Fetch Details
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Search Mode Switcher: Text Search (New) | Nearby Search (New) | Place Details (New) by ID */}
          <div className="flex items-center gap-1.5 border-b border-[#DFD3C3] pb-2">
            <button
              type="button"
              onClick={() => setActiveSearchTab('text')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                activeSearchTab === 'text'
                  ? 'bg-[#E6DEC8] border-[#8B5E34]'
                  : 'bg-[#FAF6F0] border-[#C19A6B]'
              }`}
            >
              Text Search (New)
            </button>
            <button
              type="button"
              onClick={() => setActiveSearchTab('nearby')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                activeSearchTab === 'nearby'
                  ? 'bg-[#E6DEC8] border-[#8B5E34]'
                  : 'bg-[#FAF6F0] border-[#C19A6B]'
              }`}
            >
              Nearby Search (New)
            </button>
            <button
              type="button"
              onClick={() => setActiveSearchTab('details')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                activeSearchTab === 'details'
                  ? 'bg-[#E6DEC8] border-[#8B5E34]'
                  : 'bg-[#FAF6F0] border-[#C19A6B]'
              }`}
            >
              Place Details (New) by ID
            </button>
          </div>

          {/* Active Search Form */}
          {activeSearchTab === 'text' && (
            <form onSubmit={handleTextSearch} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={textQuery}
                  onChange={(e) => setTextQuery(e.target.value)}
                  placeholder='e.g. "Spicy Vegetarian Food in Sydney, Australia" or "Fine seafood dining near Palo Alto, CA"'
                  className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono"
                />
                <button
                  type="submit"
                  disabled={isSearchingPlaces}
                  className="px-4 py-2 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono cursor-pointer shrink-0"
                >
                  {isSearchingPlaces ? 'Searching...' : 'Run Text Search'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={openNowOnly}
                    onChange={(e) => setOpenNowOnly(e.target.checked)}
                  />
                  <span>Open Now Filter</span>
                </label>
                <button
                  type="button"
                  onClick={() => setTextQuery('Fine seafood dining near Palo Alto, CA')}
                  className="underline text-[11px] cursor-pointer"
                >
                  Sample: Palo Alto Seafood
                </button>
                <button
                  type="button"
                  onClick={() => setTextQuery('EV charging stations in Mountain View, CA')}
                  className="underline text-[11px] cursor-pointer"
                >
                  Sample: EV Chargers
                </button>
              </div>
            </form>
          )}

          {activeSearchTab === 'nearby' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                <div>
                  <span className="block mb-1">Place Types (comma-separated):</span>
                  <input
                    type="text"
                    value={nearbyTypes.join(',')}
                    onChange={(e) =>
                      setNearbyTypes(
                        e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                      )
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34]"
                  />
                </div>
                <div>
                  <span className="block mb-1">Circle Radius (Meters):</span>
                  <input
                    type="number"
                    min={100}
                    max={50000}
                    step={500}
                    value={nearbyRadiusMeters}
                    onChange={(e) => setNearbyRadiusMeters(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34]"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleNearbySearch}
                disabled={isSearchingPlaces}
                className="w-full py-2 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono cursor-pointer"
              >
                {isSearchingPlaces
                  ? 'Searching Nearby Circle...'
                  : `Search Nearby (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`}
              </button>
            </div>
          )}

          {activeSearchTab === 'details' && (
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={placeIdInput}
                  onChange={(e) => setPlaceIdInput(e.target.value)}
                  placeholder="Enter a Google Place ID (e.g., ChIJj61dQgK6j4AR4GeTYWZsKWw)..."
                  className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleFetchPlaceDetailsById(placeIdInput, false)}
                  disabled={isSearchingPlaces}
                  className="px-4 py-2 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono cursor-pointer"
                >
                  Request Details
                </button>
              </div>
              <div className="text-[11px] font-mono">
                Calling Place Details (New) with an existing Place ID is more cost-effective than repeating a search request.
              </div>
            </div>
          )}

          {placesError && (
            <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#8B5E34] text-xs">
              {placesError}
            </div>
          )}

          {/* Results List */}
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {placesResults.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] text-center text-xs font-mono">
                No records found yet. Execute a Text Search (New), Nearby Search (New), or Autocomplete (New) lookup above.
              </div>
            ) : (
              placesResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlace(p);
                    if (p.location?.latitude && p.location?.longitude) {
                      setCoords({
                        lat: p.location.latitude,
                        lng: p.location.longitude,
                        label: p.displayName?.text || p.id
                      });
                    }
                  }}
                  className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                    selectedPlace?.id === p.id
                      ? 'bg-[#E6DEC8] border-[#8B5E34]'
                      : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] border-[#C19A6B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">
                      {p.displayName?.text || p.id}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[#C19A6B] shrink-0">
                      {p.primaryTypeDisplayName?.text || p.primaryType || 'Place'}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono mt-1 truncate">
                    {p.shortFormattedAddress || p.formattedAddress || 'No address available'}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono mt-1">
                    <span>Place ID: {p.id}</span>
                    {p.rating && (
                      <span>
                        ★ {p.rating} ({p.userRatingCount || 0})
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Interactive Google Map (@vis.gl/react-google-maps) with AdvancedMarkerElement */}
        <div className="lg:col-span-6 clean-panel p-5 rounded-xl border border-[#C19A6B] flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-2.5">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span className="text-sm font-bold">
                Interactive Vector Map · AdvancedMarkerElement
              </span>
            </div>
            <span className="text-[11px] font-mono">
              {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
            </span>
          </div>

          <div
            className="w-full rounded-xl overflow-hidden border border-[#8B5E34] bg-[#FAF6F0]"
            style={{ width: '100%', height: '420px' }}
          >
            {configLoaded && apiKey ? (
              <APIProvider
                apiKey={apiKey}
                language="en"
                region="US"
                solutionChannel="gmp_mcp_codeassist_v1_aistudio"
              >
                <PlacesSdkAutocompleteController
                  inputString={autocompleteInput}
                  sessionTokenStr={sessionToken}
                  onSuggestionsReady={setPredictions}
                />
                <GoogleMap
                  center={{ lat: coords.lat, lng: coords.lng }}
                  zoom={zoom}
                  mapId="DEMO_MAP_ID"
                  mapTypeId={
                    mapStylePreset === 'SATELLITE_HYBRID'
                      ? 'hybrid'
                      : mapStylePreset === 'TERRAIN_RELIEF'
                      ? 'terrain'
                      : 'roadmap'
                  }
                  colorScheme={mapStylePreset === 'HIGH_CONTRAST_BLACK' ? 'DARK' : 'LIGHT'}
                  gestureHandling="greedy"
                  onCameraChanged={(ev: MapCameraChangedEvent) => {
                    setZoom(ev.detail.zoom);
                  }}
                  onClick={(ev) => {
                    if (ev.detail.latLng) {
                      setCoords({
                        lat: Number(ev.detail.latLng.lat.toFixed(4)),
                        lng: Number(ev.detail.latLng.lng.toFixed(4)),
                        label: `Selected Map Pin (${ev.detail.latLng.lat.toFixed(4)}, ${ev.detail.latLng.lng.toFixed(4)})`
                      });
                    }
                  }}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  {/* Primary Weather / Active Coordinate Marker */}
                  <AdvancedMarker position={{ lat: coords.lat, lng: coords.lng }}>
                    <Pin background="#8B5E34" borderColor="#000000" glyphColor="#FFFFFF" />
                  </AdvancedMarker>

                  {/* Markers for all returned Places API (New) results */}
                  {placesResults.map((place) => {
                    if (!place.location?.latitude || !place.location?.longitude) return null;
                    return (
                      <AdvancedMarker
                        key={place.id}
                        position={{
                          lat: place.location.latitude,
                          lng: place.location.longitude
                        }}
                        onClick={() => setSelectedPlace(place)}
                      >
                        <Pin
                          background={selectedPlace?.id === place.id ? '#000000' : '#C19A6B'}
                          borderColor="#000000"
                          glyphColor="#FFFFFF"
                        />
                      </AdvancedMarker>
                    );
                  })}

                  {/* Markers for Route Optimization Agent Stops */}
                  {(optimizedRoute?.optimizedStops || routeStops).map((stop, idx) => (
                    <AdvancedMarker
                      key={stop.id}
                      position={{ lat: stop.latitude, lng: stop.longitude }}
                      title={`#${stop.sequenceNumber || idx + 1}: ${stop.label}`}
                    >
                      <Pin
                        background="#FAF6F0"
                        borderColor="#000000"
                        glyph={String(stop.sequenceNumber || idx + 1)}
                        glyphColor="#000000"
                      />
                    </AdvancedMarker>
                  ))}

                  {selectedPlace?.location?.latitude && selectedPlace?.location?.longitude && (
                    <InfoWindow
                      position={{
                        lat: selectedPlace.location.latitude,
                        lng: selectedPlace.location.longitude
                      }}
                      onCloseClick={() => setSelectedPlace(null)}
                    >
                      <div className="p-1 text-black font-bold text-xs max-w-[220px]">
                        <div>{selectedPlace.displayName?.text || selectedPlace.id}</div>
                        <div className="text-[11px] font-mono mt-0.5">
                          {selectedPlace.shortFormattedAddress || selectedPlace.formattedAddress}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                <MapPin className="w-6 h-6" />
                <span className="text-xs font-mono">
                  {configLoaded
                    ? 'Google Maps JavaScript API key not configured. Server-side Weather feeds remain operational.'
                    : 'Initializing Google Maps Platform SDK...'}
                </span>
              </div>
            )}
          </div>

          <div className="text-[11px] font-mono flex items-center justify-between">
            <span>Click anywhere on the map to inspect real-time Weather &amp; Nearby Places</span>
            <a
              href="https://developers.google.com/maps/documentation/places/web-service/op-overview?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline flex items-center gap-1"
            >
              <span>Places API (New) Docs</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* SECTION 3: SELECTED PLACE DETAILS (NEW), PLACE PHOTOS (NEW), ATTRIBUTES, ACCESSIBILITY & AI SUMMARIES */}
      {selectedPlace && (
        <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DFD3C3] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#8B5E34] text-[11px] font-mono">
                  Place ID: {selectedPlace.id}
                </span>
                {selectedPlace.primaryTypeDisplayName?.text && (
                  <span className="px-2 py-0.5 rounded bg-[#F5EFE6] border border-[#C19A6B] text-[11px] font-mono">
                    Primary Type: {selectedPlace.primaryTypeDisplayName.text} ({selectedPlace.primaryType})
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-black mt-1">
                {selectedPlace.displayName?.text || selectedPlace.id}
              </h3>
              <p className="text-xs font-mono mt-0.5">
                <strong>shortFormattedAddress:</strong>{' '}
                {selectedPlace.shortFormattedAddress || 'Not available'} ·{' '}
                <strong>formattedAddress:</strong>{' '}
                {selectedPlace.formattedAddress || 'Not available'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedPlace.googleMapsUri && (
                <a
                  href={selectedPlace.googleMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#F5EFE6] border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5"
                >
                  <span>View on Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {selectedPlace.googleMapsLinks?.directionsUri && (
                <a
                  href={selectedPlace.googleMapsLinks.directionsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Directions</span>
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Place Photos (New) with Dynamic Resizing */}
            <div className="lg:col-span-5 p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  <Camera className="w-4 h-4" />
                  <span>Place Photos (New) · Dynamic Resizing</span>
                </div>
                <select
                  value={photoMaxWidthPx}
                  onChange={(e) => setPhotoMaxWidthPx(Number(e.target.value))}
                  className="px-2 py-1 rounded bg-white border border-[#8B5E34] text-[11px] font-mono"
                >
                  <option value={400}>400px Width</option>
                  <option value={600}>600px Width</option>
                  <option value={1000}>1000px Width</option>
                </select>
              </div>

              {isLoadingPhoto ? (
                <div className="h-48 rounded-lg border border-[#C19A6B] bg-white flex items-center justify-center text-xs font-mono">
                  Resizing Place Photo via Places API (New)...
                </div>
              ) : resolvedPhotoUrl ? (
                <div className="space-y-1.5">
                  <img
                    src={resolvedPhotoUrl}
                    alt={selectedPlace.displayName?.text || 'Place Photo'}
                    className="w-full h-48 object-cover rounded-lg border border-[#8B5E34]"
                  />
                  {selectedPlace.photos?.[0]?.authorAttributions?.[0]?.displayName && (
                    <div className="text-[10px] font-mono">
                      Photo Attribution: {selectedPlace.photos[0].authorAttributions[0].displayName}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-48 rounded-lg border border-[#C19A6B] bg-white flex items-center justify-center text-xs font-mono text-center p-4">
                  No photo resource available for this place.
                </div>
              )}
            </div>

            {/* New Fields, Attributes, Accessibility Options & AI-Powered Summaries */}
            <div className="lg:col-span-7 space-y-4">
              {/* AI-Powered Summaries (Gemini capabilities in Places API New) */}
              <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <Sparkles className="w-4 h-4" />
                    <span>AI-Powered Summaries (Place, Review &amp; Area Summaries)</span>
                  </div>
                  <span className="text-[10px] font-mono">Powered by Google Maps &amp; Gemini</span>
                </div>

                {selectedPlace.generativeSummary?.overview?.text ||
                selectedPlace.reviewSummary?.text?.text ||
                selectedPlace.neighborhoodSummary?.overview?.content?.text ? (
                  <div className="space-y-2 text-xs">
                    {selectedPlace.generativeSummary?.overview?.text && (
                      <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                        <span className="font-mono uppercase text-[10px] block">
                          Place Summary (generativeSummary):
                        </span>
                        <p className="mt-0.5">{selectedPlace.generativeSummary.overview.text}</p>
                      </div>
                    )}
                    {selectedPlace.reviewSummary?.text?.text && (
                      <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                        <span className="font-mono uppercase text-[10px] block">
                          Review Summary (reviewSummary):
                        </span>
                        <p className="mt-0.5">{selectedPlace.reviewSummary.text.text}</p>
                      </div>
                    )}
                    {selectedPlace.neighborhoodSummary?.overview?.content?.text && (
                      <div className="p-2.5 rounded bg-white border border-[#C19A6B]">
                        <span className="font-mono uppercase text-[10px] block">
                          Area Summary (neighborhoodSummary):
                        </span>
                        <p className="mt-0.5">
                          {selectedPlace.neighborhoodSummary.overview.content.text}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs font-mono">
                    No AI-powered summary returned by Google Places database for this establishment.
                  </div>
                )}
              </div>

              {/* Accessibility Options & Place Attributes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1.5 text-xs font-mono">
                  <div className="flex items-center gap-1.5">
                    <Accessibility className="w-4 h-4" />
                    <span>Accessibility Options</span>
                  </div>
                  <div>
                    Wheelchair Parking:{' '}
                    {String(selectedPlace.accessibilityOptions?.wheelchairAccessibleParking ?? 'Unset')}
                  </div>
                  <div>
                    Wheelchair Entrance:{' '}
                    {String(selectedPlace.accessibilityOptions?.wheelchairAccessibleEntrance ?? 'Unset')}
                  </div>
                  <div>
                    Wheelchair Restroom:{' '}
                    {String(selectedPlace.accessibilityOptions?.wheelchairAccessibleRestroom ?? 'Unset')}
                  </div>
                  <div>
                    Wheelchair Seating:{' '}
                    {String(selectedPlace.accessibilityOptions?.wheelchairAccessibleSeating ?? 'Unset')}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1.5 text-xs font-mono">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>New Place Attributes</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(
                      [
                        ['outdoorSeating', selectedPlace.outdoorSeating],
                        ['liveMusic', selectedPlace.liveMusic],
                        ['menuForChildren', selectedPlace.menuForChildren],
                        ['servesCocktails', selectedPlace.servesCocktails],
                        ['servesDessert', selectedPlace.servesDessert],
                        ['servesCoffee', selectedPlace.servesCoffee],
                        ['goodForChildren', selectedPlace.goodForChildren],
                        ['allowsDogs', selectedPlace.allowsDogs],
                        ['restroom', selectedPlace.restroom],
                        ['goodForGroups', selectedPlace.goodForGroups],
                        ['goodForWatchingSports', selectedPlace.goodForWatchingSports]
                      ] as Array<[string, boolean | undefined]>
                    ).map(([attr, val]) => (
                      <span
                        key={attr}
                        className="px-2 py-0.5 rounded bg-white border border-[#C19A6B] text-[10px]"
                      >
                        {attr}: {val === undefined ? 'Unset' : val ? 'Yes' : 'No'}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Payment Options, Parking Options, EV Charge Options, Fuel Options, Entrances & Navigation Points */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>paymentOptions</span>
                  </div>
                  <div>
                    Credit: {String(selectedPlace.paymentOptions?.acceptsCreditCards ?? 'Unset')} · NFC:{' '}
                    {String(selectedPlace.paymentOptions?.acceptsNfc ?? 'Unset')}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5" />
                    <span>parkingOptions</span>
                  </div>
                  <div>
                    Free Lot: {String(selectedPlace.parkingOptions?.freeParkingLot ?? 'Unset')} · Valet:{' '}
                    {String(selectedPlace.parkingOptions?.valetParking ?? 'Unset')}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>EV / Fuel / Nav</span>
                  </div>
                  <div>
                    EV Chargers: {selectedPlace.evChargeOptions?.connectorCount ?? 0} · Fuel:{' '}
                    {selectedPlace.fuelOptions?.fuelPrices?.length ?? 0} · NavPts:{' '}
                    {selectedPlace.navigationPoints?.length ?? 0}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: POLLEN API (forecast:lookup) + FREE SOVEREIGN OPEN-METEO POLLEN & AIR QUALITY CLONE */}
      <div className="clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DFD3C3] pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Flower2 className="w-4 h-4" />
              <h3 className="text-base font-bold text-black">
                Pollen API · forecast:lookup (5-Day Universal Pollen Index &amp; Plant Profiles)
              </h3>
              <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#C19A6B] text-[10px] font-mono">
                {pollenSource || 'FREE SOVEREIGN POLLEN CLONE ACTIVE'}
              </span>
            </div>
            <p className="text-xs text-black mt-0.5 font-mono">
              5-day dailyInfo for GRASS, TREE &amp; WEED Universal Pollen Index (UPI 0-5), healthRecommendations &amp; crossReaction plantInfo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {pollenDays.map((day, idx) => (
              <button
                key={`${day.date.year}-${day.date.month}-${day.date.day}`}
                type="button"
                onClick={() => setSelectedPollenDayIdx(idx)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-mono cursor-pointer ${
                  selectedPollenDayIdx === idx
                    ? 'bg-[#E6DEC8] border-[#8B5E34]'
                    : 'bg-[#FAF6F0] border-[#C19A6B]'
                }`}
              >
                {day.date.year}-{String(day.date.month).padStart(2, '0')}-
                {String(day.date.day).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>

        {isLoadingPollen ? (
          <div className="py-4 text-center text-xs font-mono">
            Loading 5-day Pollen forecast (forecast:lookup)...
          </div>
        ) : pollenDays[selectedPollenDayIdx] ? (
          <div className="space-y-4">
            {/* Pollen Types (GRASS, TREE, WEED) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(pollenDays[selectedPollenDayIdx].pollenTypeInfo || []).map((pt) => (
                <div
                  key={pt.code}
                  className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase">
                      {pt.displayName} ({pt.code})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#8B5E34] text-[11px] font-mono">
                      UPI {pt.indexInfo?.value ?? 0}/5 · {pt.indexInfo?.category || 'None'}
                    </span>
                  </div>
                  <div className="text-xs font-mono">
                    {pt.indexInfo?.indexDescription || 'Universal Pollen Index verified'} · In Season:{' '}
                    {pt.inSeason ? 'Yes' : 'No'}
                  </div>
                  {pt.healthRecommendations && pt.healthRecommendations[0] && (
                    <div className="p-2 rounded bg-white border border-[#C19A6B] text-[11px]">
                      <strong>Health Recommendation:</strong> {pt.healthRecommendations[0]}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Plant Info & Cross-Reactions */}
            {pollenDays[selectedPollenDayIdx].plantInfo &&
              pollenDays[selectedPollenDayIdx].plantInfo!.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {pollenDays[selectedPollenDayIdx].plantInfo!.map((plant) => (
                    <div
                      key={plant.code}
                      className="p-3 rounded-xl bg-white border border-[#C19A6B] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span>
                          {plant.displayName} ({plant.code})
                        </span>
                        <span>
                          UPI {plant.indexInfo?.value ?? 0} ({plant.indexInfo?.category})
                        </span>
                      </div>
                      {plant.plantDescription && (
                        <div className="text-[11px] font-mono space-y-0.5">
                          <div>
                            Family: {plant.plantDescription.family} · Season:{' '}
                            {plant.plantDescription.season}
                          </div>
                          <div>Cross-Reaction: {plant.plantDescription.crossReaction}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
          </div>
        ) : (
          <div className="py-4 text-center text-xs font-mono">No pollen forecast data available.</div>
        )}
      </div>

      {/* SECTION 5: EARTH ENGINE & GEOSPATIAL ANALYTICS + MAPS STYLING AGENT & ROUTE OPTIMIZATION AGENT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Earth Engine & Solar/Elevation/Soil Geospatial Analytics (Free Sovereign Clone) */}
        <div className="lg:col-span-6 clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-4">
          <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-3">
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4" />
              <div>
                <h3 className="text-sm font-bold text-black">
                  Earth Engine, Elevation &amp; Solar Irradiance Analytics
                </h3>
                <span className="text-[10px] font-mono block">
                  {earthSource || 'FREE SOVEREIGN GEOSPATIAL & SOLAR CLONE'}
                </span>
              </div>
            </div>
            <Sun className="w-4 h-4" />
          </div>

          {isLoadingEarth ? (
            <div className="py-6 text-center text-xs font-mono">
              Computing Earth elevation, solar flux &amp; soil moisture...
            </div>
          ) : earthAnalytics ? (
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <span className="text-[10px] uppercase block">Terrain Elevation</span>
                <div className="text-base mt-1">
                  {earthAnalytics.elevationMeters ?? 'N/A'} meters ASL
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <span className="text-[10px] uppercase block">Est. Solar PV Yield</span>
                <div className="text-base mt-1">
                  {earthAnalytics.solarFlux.estimatedAnnualPvYieldKwhPerKwp ?? 'N/A'} kWh/kWp/yr
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <span className="text-[10px] uppercase block">Solar Shortwave / DNI</span>
                <div className="text-sm mt-1">
                  GHI: {earthAnalytics.solarFlux.shortwaveRadiationWm2 ?? 0} W/m² · DNI:{' '}
                  {earthAnalytics.solarFlux.directNormalIrradianceWm2 ?? 0} W/m²
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#C19A6B]">
                <span className="text-[10px] uppercase block">Soil Moisture &amp; NDVI Proxy</span>
                <div className="text-sm mt-1">
                  Moisture: {earthAnalytics.landSurface.soilMoistureM3M3 ?? 'N/A'} m³/m³ · NDVI:{' '}
                  {earthAnalytics.landSurface.ndviProxyIndex ?? 'N/A'}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center text-xs font-mono">
              No Earth analytics data available.
            </div>
          )}

          {/* Maps Styling Agent */}
          <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#C19A6B] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-mono">
                <Palette className="w-4 h-4" />
                <span>Maps Styling Agent · Live Vector Map Theme</span>
              </div>
              <span className="text-[10px] font-mono">FREE AGENT</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
              {(
                [
                  ['CAMEL_SOVEREIGN', 'Camel & Cream'],
                  ['HIGH_CONTRAST_BLACK', 'High Contrast'],
                  ['SATELLITE_HYBRID', 'Satellite Hybrid'],
                  ['TERRAIN_RELIEF', 'Terrain Relief']
                ] as const
              ).map(([presetId, label]) => (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => {
                    jarvisAudio.playSound('blip');
                    setMapStylePreset(presetId);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                    mapStylePreset === presetId
                      ? 'bg-[#E6DEC8] border-[#8B5E34]'
                      : 'bg-white border-[#C19A6B]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Route Optimization Agent (Free 2-Opt TSP Multi-Stop Fleet Solver) */}
        <div className="lg:col-span-6 clean-panel p-5 rounded-xl border border-[#C19A6B] space-y-4">
          <div className="flex items-center justify-between border-b border-[#DFD3C3] pb-3">
            <div className="flex items-center gap-2">
              <Route className="w-4 h-4" />
              <div>
                <h3 className="text-sm font-bold text-black">
                  Route Optimization Agent · Multi-Stop Fleet Solver
                </h3>
                <span className="text-[10px] font-mono block">
                  {optimizedRoute?.algorithm || 'SOVEREIGN_2OPT_TSP_HAVERSINE_SOLVER'} (100% Free)
                </span>
              </div>
            </div>
            {optimizedRoute && (
              <span className="px-2.5 py-1 rounded bg-[#FAF6F0] border border-[#8B5E34] text-xs font-mono">
                {optimizedRoute.totalDistanceKm} km · ~{optimizedRoute.estimatedDurationMinutes} min
              </span>
            )}
          </div>

          {/* Add current map pin or custom stop to fleet route */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newStopLabel}
              onChange={(e) => setNewStopLabel(e.target.value)}
              placeholder={`Add current map pin (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}) as fleet stop...`}
              className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#8B5E34] text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => {
                jarvisAudio.playSound('blip');
                const label =
                  newStopLabel.trim() ||
                  `Stop ${routeStops.length + 1} (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`;
                setRouteStops((prev) => [
                  ...prev,
                  {
                    id: `stop-${Date.now()}`,
                    label,
                    latitude: coords.lat,
                    longitude: coords.lng
                  }
                ]);
                setNewStopLabel('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Stop</span>
            </button>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {(optimizedRoute?.optimizedStops || routeStops).map((stop, idx) => (
              <div
                key={stop.id}
                className="p-2.5 rounded-lg bg-[#FAF6F0] border border-[#C19A6B] flex items-center justify-between gap-2 text-xs font-mono"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded bg-white border border-[#8B5E34]">
                    #{stop.sequenceNumber || idx + 1}
                  </span>
                  <div className="truncate">
                    <span className="block truncate">{stop.label}</span>
                    <span className="text-[10px] block">
                      ({stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)})
                      {stop.legDistanceKm !== undefined && idx > 0
                        ? ` · +${stop.legDistanceKm} km (${stop.legDurationMinutes} min)`
                        : ' · Origin Depot'}
                    </span>
                  </div>
                </div>
                {routeStops.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setRouteStops((prev) => prev.filter((item) => item.id !== stop.id))
                    }
                    className="p-1 rounded bg-white border border-[#C19A6B] hover:border-[#8B5E34] cursor-pointer shrink-0"
                    title="Remove stop"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleRunRouteOptimization(routeStops)}
            disabled={isOptimizingRoute}
            className="w-full py-2 rounded-lg bg-[#F5EFE6] hover:bg-[#E6DEC8] border border-[#8B5E34] text-xs font-mono cursor-pointer"
          >
            {isOptimizingRoute
              ? 'Optimizing Fleet Sequence...'
              : 'Re-Optimize Multi-Stop Fleet Sequence (2-Opt TSP)'}
          </button>
        </div>
      </div>
    </div>
  );
};
