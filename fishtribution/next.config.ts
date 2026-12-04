import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    turbopack: {
    },
    /* if I left this in here by mistake, please tell me to remove it */
     allowedDevOrigins: ["apple-blah-gating.ngrok-free.dev"],
};

export default nextConfig;