import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    outputFileTracingIncludes: {
        "/api/demoFishTiles/*": ["./data/demo-catches.json.gz"],
    },
    turbopack: {
    },
    
};

export default nextConfig;