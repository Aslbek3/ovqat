import type { MetadataRoute } from "next";

/** Qidiruv tizimlariga hech narsa ko'rsatilmaydi (Mini App — shaxsiy) */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}