// Yuklanish skeletlari — yangi karta shakllariga mos (faqat opacity animatsiyasi)

export function Skel({ w = "100%", h = 16, r = 10, className = "" }: { w?: number | string; h?: number; r?: number; className?: string }) {
  return <span className={`skel ${className}`} style={{ width: w, height: h, borderRadius: r }} aria-hidden />;
}

/** Tekis ro'yxat: ajratgichli qatorlar (karta emas) */
export function ListSkeleton({ rows = 6, emoji = true }: { rows?: number; emoji?: boolean }) {
  return (
    <ul className="flat-list" aria-busy="true" aria-label="Yuklanmoqda">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flat-row sk-row">
          {emoji && <Skel w={36} h={36} r={18} />}
          <span className="sk-lines">
            <Skel w={`${55 + ((i * 17) % 35)}%`} h={16} />
            <Skel w="38%" h={12} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Retsept: kategoriya rangidagi hero blok + tekis ro'yxat */
export function RecipeSkeleton() {
  return (
    <div className="page" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="sk-recipe-hero">
        <Skel w={44} h={44} r={22} />
        <Skel w={72} h={72} r={36} />
        <Skel w="70%" h={28} />
        <Skel w="50%" h={14} />
      </div>
      <Skel h={56} r={16} />
      <ListSkeleton rows={6} emoji={false} />
    </div>
  );
}

/** Bosh sahifa: sarlavha + qidiruv + "Bugun" kartasi + tugma */
export function HomeSkeleton() {
  return (
    <div className="sk-home" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="sk-head">
        <Skel w="52%" h={28} />
        <Skel w="34%" h={14} />
      </div>
      <Skel h={44} r={14} />
      <div className="sk-hero">
        <Skel w={64} h={64} r={32} />
        <span className="sk-lines">
          <Skel w="70%" h={28} />
          <Skel w="45%" h={14} />
          <Skel w="60%" h={14} />
        </span>
      </div>
      <Skel h={54} r={16} />
    </div>
  );
}