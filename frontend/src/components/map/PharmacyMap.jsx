import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function FlyTo({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { animate: true, duration: 0.8 });
  }, [center, zoom]);
  return null;
}

export default function PharmacyMap({ pharmacies = [], center = [36.8065, 10.1815], zoom = 13 }) {
  return (
    <MapContainer center={center} zoom={zoom} style={{ height: "100%", width: "100%", borderRadius: "12px" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyTo center={center} zoom={zoom} />
      {pharmacies.map((p) => {
        if (!p.location?.coordinates) return null;
        const [lng, lat] = p.location.coordinates;
        return (
          <Marker key={p._id} position={[lat, lng]}>
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{p.name}</p>
                <p className="text-gray-500 text-xs">{p.address}</p>
                {p.phone && <p className="text-gray-500 text-xs">📞 {p.phone}</p>}
                <Link to={`/pharmacies/${p._id}`} className="text-blue-500 hover:underline mt-1 block text-xs">
                  Voir les stocks →
                </Link>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
