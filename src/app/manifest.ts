import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PartsPantas",
    short_name: "PartsPantas",
    description: "Spare-part prices from many shops, in one tap.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#08254F",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
