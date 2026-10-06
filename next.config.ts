import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // tesseract.js lanza un worker (worker_threads) y debe cargarse con require nativo, no empaquetado
  serverExternalPackages: ["tesseract.js"],
};

export default nextConfig;
