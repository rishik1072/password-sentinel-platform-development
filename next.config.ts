import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "hash-wasm", "bcryptjs", "jsonwebtoken"],
  poweredByHeader: false,
};

export default nextConfig;
