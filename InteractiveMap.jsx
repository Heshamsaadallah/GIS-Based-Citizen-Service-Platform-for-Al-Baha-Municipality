import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Navigation, ZoomIn, ZoomOut } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// إصلاح أيقونات Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// إحداثيات مدينة الباحة
const ALBAHA_CENTER = [20.0129, 41.4677];
const DEFAULT_ZOOM = 13;

// أيقونات مخصصة للطلبات حسب النوع والحالة
const createCustomIcon = (type, status) => {
  const colors = {
    'Submitted': '#6b7280',
    'Under Review': '#f59e0b',
    'In Progress': '#3b82f6',
    'Completed': '#10b981'
  };

  const color = colors[status] || colors['Submitted'];
  
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: bold;
      ">
        📍
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
  });
};

// مكون للتعامل مع النقر على الخريطة
const MapClickHandler = ({ onLocationSelect, isSelecting }) => {
  useMapEvents({
    click: (e) => {
      if (isSelecting && onLocationSelect) {
        onLocationSelect({
          lat: e.latlng.lat,
          lng: e.latlng.lng
        });
      }
    }
  });
  return null;
};

const InteractiveMap = ({ 
  requests = [], 
  selectedLocation = null,
  onLocationSelect = null,
  isSelecting = false,
  showControls = true,
  height = '400px'
}) => {
  const [mapCenter, setMapCenter] = useState(ALBAHA_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);
  const [userLocation, setUserLocation] = useState(null);
  const mapRef = useRef();

  useEffect(() => {
    // محاولة الحصول على موقع المستخدم
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
        },
        (error) => {
          console.log('لا يمكن الحصول على الموقع:', error);
        }
      );
    }
  }, []);

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (map) {
      map.setZoom(map.getZoom() + 1);
    }
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (map) {
      map.setZoom(map.getZoom() - 1);
    }
  };

  const handleGoToUserLocation = () => {
    if (userLocation) {
      setMapCenter(userLocation);
      setMapZoom(16);
    } else {
      // طلب الموقع مرة أخرى
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            const location = [latitude, longitude];
            setUserLocation(location);
            setMapCenter(location);
            setMapZoom(16);
          },
          (error) => {
            alert('لا يمكن الحصول على موقعك الحالي');
          }
        );
      }
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'Submitted': { label: 'تم التقديم', variant: 'secondary' },
      'Under Review': { label: 'قيد المراجعة', variant: 'default' },
      'In Progress': { label: 'قيد التنفيذ', variant: 'default' },
      'Completed': { label: 'مكتمل', variant: 'default' }
    };

    const config = statusConfig[status] || statusConfig['Submitted'];
    return (
      <Badge variant={config.variant} className="text-xs">
        {config.label}
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="relative">
      <div style={{ height }} className="rounded-lg overflow-hidden border">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%' }}
          ref={mapRef}
          className="ltr"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* معالج النقر على الخريطة */}
          <MapClickHandler 
            onLocationSelect={onLocationSelect}
            isSelecting={isSelecting}
          />
          
          {/* موقع المستخدم */}
          {userLocation && (
            <Marker 
              position={userLocation}
              icon={L.divIcon({
                className: 'user-location-marker',
                html: `
                  <div style="
                    background-color: #3b82f6;
                    width: 16px;
                    height: 16px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                  "></div>
                `,
                iconSize: [22, 22],
                iconAnchor: [11, 11]
              })}
            >
              <Popup>
                <div className="text-center">
                  <p className="font-medium">موقعك الحالي</p>
                </div>
              </Popup>
            </Marker>
          )}
          
          {/* الموقع المحدد */}
          {selectedLocation && (
            <Marker 
              position={[selectedLocation.lat, selectedLocation.lng]}
              icon={L.divIcon({
                className: 'selected-location-marker',
                html: `
                  <div style="
                    background-color: #ef4444;
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 12px;
                    font-weight: bold;
                  ">
                    📍
                  </div>
                `,
                iconSize: [30, 30],
                iconAnchor: [15, 15],
                popupAnchor: [0, -15]
              })}
            >
              <Popup>
                <div className="text-center">
                  <p className="font-medium">الموقع المحدد</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                  </p>
                </div>
              </Popup>
            </Marker>
          )}
          
          {/* طلبات الخدمة */}
          {requests.map((request) => {
            if (!request.location) return null;
            
            const location = JSON.parse(request.location);
            return (
              <Marker
                key={request.id}
                position={[location.lat, location.lng]}
                icon={createCustomIcon(request.request_type, request.status)}
              >
                <Popup maxWidth={300}>
                  <Card className="border-0 shadow-none">
                    <CardHeader className="p-3 pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">{request.request_type}</CardTitle>
                        {getStatusBadge(request.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                      <p className="text-sm text-muted-foreground mb-2">
                        {request.description.length > 100 
                          ? `${request.description.substring(0, 100)}...` 
                          : request.description
                        }
                      </p>
                      <div className="text-xs text-muted-foreground">
                        <p>تاريخ التقديم: {formatDate(request.submitted_at)}</p>
                        {request.assigned_staff && (
                          <p>المسؤول: {request.assigned_staff.full_name}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
      
      {/* أدوات التحكم */}
      {showControls && (
        <div className="absolute top-4 left-4 flex flex-col gap-2 z-[1000]">
          <Button
            size="sm"
            variant="outline"
            className="bg-white shadow-md"
            onClick={handleZoomIn}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-white shadow-md"
            onClick={handleZoomOut}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-white shadow-md"
            onClick={handleGoToUserLocation}
          >
            <Navigation className="h-4 w-4" />
          </Button>
        </div>
      )}
      
      {/* رسالة تحديد الموقع */}
      {isSelecting && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[1000]">
          <Card className="bg-primary text-primary-foreground">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span className="text-sm">انقر على الخريطة لتحديد الموقع</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default InteractiveMap;

