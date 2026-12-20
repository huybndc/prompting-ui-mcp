import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  poweredByHeader: false,
  serverExternalPackages: ["playwright-core"],
  devIndicators: false,
  allowedDevOrigins: (process.env.ALLOWED_HOSTS ?? "").split(",")
    .map(h => h.trim().replace(/:\d+$/, "")).filter(h => /^[a-z0-9.-]+$/i.test(h)),
};

export default nextConfig;
