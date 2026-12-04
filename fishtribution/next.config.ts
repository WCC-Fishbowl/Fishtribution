import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/litert/*": ["./node_modules/@litertjs/core/wasm/*"],
  },
};

export default nextConfig;
