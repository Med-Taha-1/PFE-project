import { useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export default function MapLocationPicker({ initialLat, initialLng, onSave, loading }) {
  const defaultLat = initialLat || 36.8065;
  const defaultLng = initialLng || 10.1815;

  const [picked, setPicked] = useState(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  );

  const handlePick = useCallback((pos) => {
    setPicked(pos);
  }, []);

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500 flex items-center gap-2">
        <span>📍</span>
        Cliquez sur la carte pour définir votre localisation
      </p>
      <div className="rounded-2xl overflow-hidden border border-gray-200" style={{ height: 360 }}>
        <MapContainer
          center={[defaultLat, defaultLng]}
          zoom={13}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={handlePick} />
          {picked && <Marker position={[picked.lat, picked.lng]} />}
        </MapContainer>
      </div>

      {picked && (
        <div className="flex items-center justify-between bg-green-50 border border-green-100 rounded-xl px-4 py-3">
          <div className="text-sm text-green-800">
            <span className="font-semibold">Position sélectionnée:</span>{" "}
            {picked.lat.toFixed(5)}, {picked.lng.toFixed(5)}
          </div>
          <button
            onClick={() => onSave(picked.lat, picked.lng)}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
            style={{ background: loading ? "#9ca3af" : "#059669" }}
          >
            {loading ? "Sauvegarde..." : "💾 Sauvegarder"}
          </button>
        </div>
      )}
    </div>
  );
}
