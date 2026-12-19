const isProd = process.env.NODE_ENV === 'production';

function getSupabaseOrigin() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const isHttps = parsed.protocol === 'https:';
    const isDevLocalHttp =
      !isProd &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

    if (!isHttps && !isDevLocalHttp) {
      console.warn('[next.config] Ignoring NEXT_PUBLIC_SUPABASE_URL: HTTPS is required in production.');
      return null;
    }

    return parsed;
  } catch {
    console.warn('[next.config] Ignoring malformed NEXT_PUBLIC_SUPABASE_URL.');
    return null;
  }
}

const supabaseUrl = getSupabaseOrigin();
const supabasePattern = supabaseUrl
  ? {
      protocol: supabaseUrl.protocol.slice(0, -1),
      hostname: supabaseUrl.hostname,
      pathname: '/storage/v1/object/public/**',
    }
  : null;

function buildContentSecurityPolicy() {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    // Next.js fast refresh needs unsafe-eval only in development; omitted in production.
    ...(isProd ? [] : ["'unsafe-eval'"]),
    'https://va.vercel-scripts.com',
    'https://www.googletagmanager.com',
  ];

  const connectSrc = [
    "'self'",
    ...(supabaseUrl ? [supabaseUrl.origin] : []),
    'https://vitals.vercel-insights.com',
    'https://va.vercel-scripts.com',
    'https://www.google-analytics.com',
    'https://region1.google-analytics.com',
  ];

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    // data: is required for WaterRipple SVG <feImage href="data:image/png;base64,..."> refraction maps.
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    // Framer Motion, Tailwind utilities, and WaterRipple live element.style.filter require inline styles.
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSrc.join(' ')}`,
    `connect-src ${connectSrc.join(' ')}`,
    "worker-src 'self' blob:",
  ];

  return directives.join('; ');
}

const securityHeaders = [
  { key: 'Content-Security-Policy', value: buildContentSecurityPolicy() },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  ...(isProd
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: supabasePattern ? [supabasePattern] : [],
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: securityHeaders,
    },
  ],
};
export default nextConfig;
