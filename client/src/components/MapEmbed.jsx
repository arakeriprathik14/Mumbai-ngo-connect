// Google Maps for an NGO. Works without an API key; uses the Embed API when a key is set.
export default function MapEmbed({ ngo }) {
  const place = [ngo.address || ngo.name, ngo.address ? '' : ngo.area, 'Mumbai'].filter(Boolean).join(', ');
  const q = encodeURIComponent(place);
  const key = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  const src = key
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${q}`
    : `https://www.google.com/maps?q=${q}&output=embed`;
  return (
    <>
      <iframe className="map" title={`Map of ${ngo.name}`} loading="lazy" src={src} />
      <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`}>
        Get directions
      </a>
    </>
  );
}
