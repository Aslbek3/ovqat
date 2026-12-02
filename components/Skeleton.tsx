// Yuklanish paytidagi "skelet" ko'rinishlar (faqat opacity animatsiyasi — sekin telefonda ham yengil)

export function Skel({ w = "100%", h = 16, r = 10, className = "" }: { w?: number | string; h?: number; r?: number; className?: string }) {
  return <span className={`skel ${className}`} style={{ width: w, height: h, borderRadius: r }} aria-hidden />;
}

export function ListSkeleton({ rows = 6, emoji = true }: { rows?: number; emoji?: boolean }) {
  return (
    <ul className="list" aria-busy="true" aria-label="Yuklanmoqda">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="row">
          {emoji && <Skel w={32} h={32} r={10} />}
          <span className="row-main">
            <Skel w={`${55 + ((i * 17) % 35)}%`} h={16} />
            <Skel w="40%" h={12} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RecipeSkeleton() {
  return (
    <div className="page" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="recipe-head">
        <Skel w={44} h={44} r={12} />
        <span className="row-main">
          <Skel w="70%" h={26} />
          <Skel w="40%" h={14} />
        </span>
      </div>
      <Skel h={64} r={18} />
      <ListSkeleton rows={6} emoji={false} />
      <ListSkeleton rows={4} emoji={false} />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="home-skel" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="stage">
        <div className="stage-idle">
          <Skel w={72} h={72} r={36} />
          <Skel w="60%" h={22} />
          <Skel w="45%" h={14} />
        </div>
      </div>
      <Skel h={72} r={22} />
      <div className="quick-row">
        {[1, 2, 3, 4].map((k) => (
          <Skel key={k} h={64} r={16} />
        ))}
      </div>
    </div>
  );
}
