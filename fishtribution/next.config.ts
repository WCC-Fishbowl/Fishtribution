import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/demoFishTiles/*": ["./data/demo-catches.json.gz"],
    "/litert/*": ["./node_modules/@litertjs/core/wasm/*"],
  },
};

export default nextConfig;
