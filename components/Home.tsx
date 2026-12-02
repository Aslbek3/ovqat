"use client";
import { useState } from "react";
import Picker from "./Picker";
import PlanCards, { HomeHeader, usePlans } from "./PlanCards";
import WishPanel from "./WishPanel";
import HomeSearch from "./HomeSearch";
import { useApp } from "./AppProvider";

/** Bosh sahifa rolga qarab: oshpaz — tanlash ekrani; a'zo — soddalashtirilgan "Bugun" ekrani */
export default function Home() {
  const { isCook } = useApp();
  return isCook ? <CookHome /> : <MemberHome />;
}

function CookHome() {
  const [key, setKey] = useState(0);
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const { plans, reload } = usePlans(2, key);
  const planned = () => setKey((k) => k + 1);
  return (
    <Picker
      onPlanned={planned}
      primaryHidden={sheetOpen}
      before={
        <>
          <HomeSearch canPlan onPlanned={planned} onSheet={setSheetOpen} />
          {error && <p className="error">{error}</p>}
          <PlanCards plans={plans} canManage reload={reload} onError={setError} />
        </>
      }
      after={<WishPanel canPlan onPlanned={planned} onSheet={setSheetOpen} />}
    />
  );
}

function MemberHome() {
  const [error, setError] = useState("");
  const { plans, reload } = usePlans(2);
  return (
    <div className="page home hm-page">
      <HomeHeader />
      <HomeSearch canPlan={false} />
      {error && <p className="error">{error}</p>}
      <PlanCards plans={plans} canManage={false} reload={reload} onError={setError} />
      <WishPanel canPlan={false} />
    </div>
  );
}
