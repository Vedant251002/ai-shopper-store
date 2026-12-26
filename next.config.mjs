/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    // Server actions only carry small forms; refuse anything bigger.
    serverActions: { bodySizeLimit: "200kb" },
  },
};

export default nextConfig;
