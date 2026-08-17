import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/*": ["./node_modules/argon2/build/Release/*.node"],
  },
  poweredByHeader: false,
  typedRoutes: true,
};

export default nextConfig;