import { ImageResponse } from 'next/og';

export const alt = 'Notre Appart : cherchez votre appartement à plusieurs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 90, color: 'white', background: 'linear-gradient(135deg, #2563eb, #4f46e5 50%, #9333ea)' }}>
        <svg width="120" height="120" viewBox="0 0 64 64"><path d="M32 13 10 32h7v18h11V38h8v12h11V32h7z" fill="white" /></svg>
        <div style={{ fontSize: 96, fontWeight: 700, marginTop: 20 }}>Notre Appart</div>
        <div style={{ fontSize: 46, marginTop: 20, lineHeight: 1.3 }}>
          Cherchez votre appartement à plusieurs : annonces, visites et avis de chacun au même endroit.
        </div>
      </div>
    ),
    size
  );
}
