"use client";
import { useState } from "react";
import Picker from "./Picker";
import PlanCards, { usePlans } from "./PlanCards";
import WishPanel from "./WishPanel";
import HomeSearch from "./HomeSearch";
import { useApp } from "./AppProvider";
import { currentSeason } from "@/lib/constants";
import { seasonBanner } from "@/lib/client";

/** Bosh sahifa rolga qarab: oshpaz — tanlash ekrani; a'zo — soddalashtirilgan "Bugun" ekrani */
export default function Home() {
  const { isCook } = useApp();
  return isCook ? <CookHome /> : <MemberHome />;
}

function CookHome() {
  const [key, setKey] = useState(0);
  const [error, setError] = useState("");
  const { plans, reload, error: loadError } = usePlans(2, key);
  return (
    <Picker
      onPlanned={() => setKey((k) => k + 1)}
      before={
        <>
          <HomeSearch canPlan onPlanned={() => setKey((k) => k + 1)} />
          {error && <p className="error">{error}</p>}
          {plans === null && loadError && <LoadError message={loadError} onRetry={reload} />}
          {(plans === null ? !loadError : plans.length > 0) && <PlanCards plans={plans} canManage reload={reload} onError={setError} />}
        </>
      }
      after={<WishPanel canPlan onPlanned={() => setKey((k) => k + 1)} />}
    />
  );
}

function MemberHome() {
  const { me } = useApp();
  const [error, setError] = useState("");
  const { plans, reload, error: loadError } = usePlans(2);
  const banner = seasonBanner(currentSeason());
  return (
    <div className="page home">
      <header className="page-head">
        <h1>🍽️ {me.group?.name}</h1>
        {banner && <p className="muted small">{banner}</p>}
      </header>
      <HomeSearch canPlan={false} />
      {error && <p className="error">{error}</p>}
      {plans === null && loadError ? (
        <LoadError message={loadError} onRetry={reload} />
      ) : (
        <PlanCards plans={plans} canManage={false} reload={reload} onError={setError} />
      )}
      <WishPanel canPlan={false} />
    </div>
  );
}
function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="error load-error" role="alert">
      <span>Rejani yuklab bo&apos;lmadi: {message}</span>
      <button className="link-btn" onClick={onRetry}>
        Qayta urinish
      </button>
    </div>
  );
}
