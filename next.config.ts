import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  poweredByHeader: false,
  serverExternalPackages: ["playwright-core"],
  devIndicators: false,
  // A page framing the studio could steal User's click, which counts as his approval.
  headers: async () => [{ source: "/studio", headers: [{ key: "content-security-policy", value: "frame-ancestors 'self'" }] }],
  allowedDevOrigins: (process.env.ALLOWED_HOSTS ?? "").split(",")
    .map(h => h.trim().replace(/:\d+$/, "")).filter(h => /^[a-z0-9.-]+$/i.test(h)),
};

export default nextConfig;
