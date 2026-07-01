/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A stray package-lock.json in the parent home directory makes Next infer the
  // wrong workspace root (which breaks .env.local resolution). Pin it here.
  turbopack: {
    root: import.meta.dirname,
  },
};

export default nextConfig;
