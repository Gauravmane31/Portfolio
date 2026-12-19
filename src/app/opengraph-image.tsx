import { ImageResponse } from 'next/og';

export const alt = 'Gaurav Amol Mane – Portfolio';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          justifyContent: 'center', padding: 80, background: '#04111D', color: '#F1F5F9',
        }}
      >
        <div style={{ color: '#54DFF2', fontSize: 24, letterSpacing: 6 }}>
          SOFTWARE ENGINEER · C++ · FULL-STACK · AI/ML
        </div>
        <div style={{ fontSize: 88, fontWeight: 700, marginTop: 20 }}>Gaurav Amol Mane</div>
        <div style={{ fontSize: 34, color: '#9AAAC0', marginTop: 24 }}>
          Building intelligent products and high-performance systems.
        </div>
      </div>
    ),
    size,
  );
}
