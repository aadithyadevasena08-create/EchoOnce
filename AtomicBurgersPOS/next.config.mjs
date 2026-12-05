/**
 * EchoOnce is the payment backend for this POS. Browser calls go to this
 * site's own `/api/*`, which is proxied to EchoOnce, so the POS never needs
 * CORS and the EchoOnce address lives in one place.
 */
const ECHOONCE_ORIGIN = (
  process.env.ECHOONCE_ORIGIN || 'https://echoonce-payments.netlify.app'
).replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${ECHOONCE_ORIGIN}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
