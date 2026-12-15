import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      // Marzo 2027: Bosques Comestibles Full y Jardines Ecológicos Full están activos nuevamente.
      // Las ediciones cortas de noviembre 2026 (Monte Comestible y Jardín de Mariposas) cerraron y
      // redirigen a los cursos largos vigentes de marzo 2027 para no dejar ningún 404 (incl. /tu-jardin-de-mariposas).
      {
        source: "/cursos/monte-comestible",
        destination: "/cursos/bosques-comestibles-semipresencial",
        permanent: false,
      },
      {
        source: "/cursos/jardin-de-mariposas",
        destination: "/cursos/jardines-ecologicos-full",
        permanent: false,
      },
      // Verano 2027: redirecciones desde slugs históricos y atajos cortos hacia los nombres nuevos.
      {
        source: "/cursos/construccion-natural-biopiscinas-y-humedales-construidos",
        destination: "/cursos/biopiscinas-y-ecosistemas-filtrantes",
        permanent: false,
      },
      {
        source: "/cursos/biopiscinas",
        destination: "/cursos/biopiscinas-y-ecosistemas-filtrantes",
        permanent: false,
      },
      {
        source: "/cursos/plantas-medicinales-botiquin-natural",
        destination: "/cursos/botiquin-natural-en-casa",
        permanent: false,
      },
      {
        source: "/cursos/botiquin-natural",
        destination: "/cursos/botiquin-natural-en-casa",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co", // Wildcard for any Supabase project
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com", // Cloudinary CDN
      },
    ],
  },
};

export default nextConfig;
