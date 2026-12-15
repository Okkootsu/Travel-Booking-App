interface SimpleMapProps {
  lat: number;
  lng: number;
  zoom?: number;
}

export default function SimpleMap({ lat, lng, zoom = 15 }: SimpleMapProps) {
  const mapUrl = `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;

  return (
    <div className="h-[340px] w-full overflow-hidden rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA]">
      <iframe
        src={mapUrl}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        title="Property location map"
      />
    </div>
  );
}
