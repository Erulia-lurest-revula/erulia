// Hard guard: mock mode must be unreachable in a production build regardless
// of env mistakes. NEXT_PUBLIC_CC_PROVIDER selects the town's data provider,
// but because NEXT_PUBLIC_* is client-visible it is never the only control —
// this build-time check is. (Gate UI-A ruling, Flag 3.)
if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_CC_PROVIDER !== "http") {
  throw new Error(
    "NEXT_PUBLIC_CC_PROVIDER must be 'http' in production builds — mock mode is dev-only.",
  );
}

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
