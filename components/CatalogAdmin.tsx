"use client";
import DishManager from "./DishManager";
import { useApp } from "./AppProvider";

/** Asosiy (umumiy) katalog — faqat SUPERADMIN. Hech qanday oilaning ichini ko'rsatmaydi. */
export default function CatalogAdmin() {
  const { me } = useApp();
  if (!me.isSuper) return <div className="page"><p className="error">Bu bo&apos;lim faqat superadmin uchun</p></div>;
  return <DishManager scope="catalog" />;
}