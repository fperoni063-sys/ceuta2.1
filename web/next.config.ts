import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      // El curso largo de Bosques se ocultó: anuncios y enlaces viejos no pueden caer en un 404.
      {
        source: "/cursos/bosques-comestibles-semipresencial",
        destination: "/cursos/monte-comestible",
        permanent: false,
      },
      // El Jardines largo (12.600, inicio el 9/9) se ocultó el 17/11: va al curso de un mes.
      {
        source: "/cursos/jardines-ecologicos-full",
        destination: "/cursos/jardin-de-mariposas",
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
