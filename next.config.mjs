/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["web-push"],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
