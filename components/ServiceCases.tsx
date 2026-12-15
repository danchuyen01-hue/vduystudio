"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { DbProject } from "@/lib/data";
import type { Lang } from "@/lib/i18n";
import type { ServiceItem } from "@/lib/services";
import { toView, projectLabels } from "@/components/v3/chapters/projects/model";
import PlatformMark from "@/components/v3/ui/PlatformMark";
import VerifiedTick from "@/components/v3/ui/VerifiedTick";

// Case thực tế cho trang dịch vụ: lấy từ bảng `projects` (admin → Dự án) theo nền tảng,
// gắn vào từng hạng mục dựa trên "Loại dịch vụ" (tag) mà admin nhập.

const fold = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();

// [từ khoá trong tag, từ khoá trong tên hạng mục] — áp theo thứ tự, cái cụ thể trước.
const RULES: [RegExp, RegExp][] = [
  [/livestream|live/, /livestream/],
  [/gio hang|tiktok shop|\bshop\b/, /gio hang|shop/],
  [/fanpage|\bpage\b/, /fanpage/],
  [/tich xanh|verif|xac minh|meta verified/, /tich xanh|verif/],
  [/mo khoa|khang|khoi phuc|unlock|recover|checkpoint/, /mo khoa tai khoan|unlock account|personal account|account recovery|mo khoa/],
  [/booking|dau bao|\bbao\b|press/, /booking|press/],
  [/\bpr\b|seo|viet bai|content|article/, /\bpr\b|seo|article/],
  [/landing|portfolio/, /landing|portfolio/],
  [/web ban hang|ban hang|e-?commerce|website ban/, /ban hang|e-?commerce/],
  [/phan mem|cong cu|tool|software|app/, /phan mem|cong cu|software|tool/],
];

export function caseServiceIndex(tag: string | null, services: ServiceItem[]): number {
  const t = fold(tag ?? "");
  if (!t) return -1;
  const titles = services.map((s) => fold(s.title));
  // 1) tag trùng (hoặc nằm trong) tên hạng mục
  const exact = titles.findIndex((s) => s === t || s.includes(t) || t.includes(s));
  if (exact >= 0) return exact;
  // 2) theo nhóm từ khoá
  for (const [tagRe, svcRe] of RULES) {
    if (!tagRe.test(t)) continue;
    const i = titles.findIndex((s) => svcRe.test(s));
    if (i >= 0) return i;
  }
  return -1;
}

const TX = {
  vi: {
    tag: "Case thực tế",
    title: "Minh chứng triển khai",
    serif: "kết quả thật, ảnh chụp thật",
    all: "Tất cả",
    other: "Khác",
    zoom: "Bấm để phóng to",
    open: "Xem tài khoản ↗",
    close: "Đóng",
    prev: "Ảnh trước",
    next: "Ảnh sau",
    more: "Xem tất cả dự án →",
    count: (n: number) => `${n} case`,
  },
  en: {
    tag: "Real cases",
    title: "Proof of delivery",
    serif: "real results, real screenshots",
    all: "All",
    other: "Other",
    zoom: "Tap to enlarge",
    open: "View account ↗",
    close: "Close",
    prev: "Previous",
    next: "Next",
    more: "See all projects →",
    count: (n: number) => `${n} case${n > 1 ? "s" : ""}`,
  },
};

export default function ServiceCases({
  cases,
  services,
  lang,
  slug,
  filter,
  onFilter,
}: {
  cases: DbProject[];
  services: ServiceItem[];
  lang: Lang;
  slug: string;
  filter: number | "all";
  onFilter: (f: number | "all") => void;
}) {
  const t = TX[lang];
  const labels = projectLabels(lang);

  const items = useMemo(
    () =>
      cases.map((p, i) => {
        const v = toView(p, lang, i);
        const svc = caseServiceIndex(p.tag, services);
        return { v, svc, img: p.image_url || null, label: svc >= 0 ? services[svc].title : v.outcome };
      }),
    [cases, services, lang]
  );

  // Bộ lọc: chỉ hiện hạng mục có case.
  const chips = useMemo(() => {
    const out: { key: number | "all"; label: string; n: number }[] = [{ key: "all", label: t.all, n: items.length }];
    services.forEach((s, i) => {
      const n = items.filter((x) => x.svc === i).length;
      if (n) out.push({ key: i, label: s.title, n });
    });
    const other = items.filter((x) => x.svc < 0).length;
    if (other && out.length > 1) out.push({ key: -1, label: t.other, n: other });
    return out;
  }, [items, services, t]);

  // Đưa nút lọc đang chọn vào giữa thanh (trên mobile thanh cuộn ngang).
  const chipsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = chipsRef.current;
    const on = bar?.querySelector<HTMLElement>(".sdx-chip.on");
    if (!bar || !on) return;
    bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [filter]);

  const shown = filter === "all" ? items : items.filter((x) => x.svc === filter);
  const withImg = shown.filter((x) => x.img);

  // Lightbox
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) => setOpen((o) => (o == null ? o : (o + d + withImg.length) % withImg.length)),
    [withImg.length]
  );
  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close, step]);

  const active = open != null ? withImg[open] : null;

  return (
    <section className="sdx-sec night sdx-cases-sec" id="case-thuc-te">
      <div className="sdx-wrap">
        <div className="sdx-cases-head" data-rv>
          <div>
            <div className="sdx-tag">{t.tag}</div>
            <h2 className="sdx-h2">{t.title}</h2>
            <p className="sdx-h2-serif">{t.serif}</p>
          </div>
          <div className="sdx-cases-count">
            <b>{String(items.length).padStart(2, "0")}</b>
            <span>{t.count(items.length)}</span>
          </div>
        </div>

        {chips.length > 2 && (
          <div className="sdx-chips" role="tablist" ref={chipsRef}>
            {chips.map((c) => (
              <button
                key={String(c.key)}
                type="button"
                role="tab"
                aria-selected={filter === c.key}
                className={`sdx-chip ${filter === c.key ? "on" : ""}`}
                onClick={() => onFilter(c.key)}
              >
                {c.label}
                <em>{c.n}</em>
              </button>
            ))}
          </div>
        )}

        <div className="sdx-cases">
          {shown.map(({ v, img, label }, k) => {
            const imgIndex = img ? withImg.findIndex((x) => x.v.id === v.id) : -1;
            return (
              <article className={`sdx-case ${img ? "" : "noimg"}`} key={v.id} style={{ ["--d" as string]: `${(k % 4) * 70}ms` }}>
                {img ? (
                  <button type="button" className="sdx-case-shot" onClick={() => setOpen(imgIndex)} aria-label={`${t.zoom}: ${v.title}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt={v.title} loading="lazy" decoding="async" />
                    <span className="sdx-case-zoom" aria-hidden>⤢</span>
                  </button>
                ) : (
                  <div className="sdx-case-shot empty" aria-hidden>
                    <PlatformMark platform={slug} size={48} />
                  </div>
                )}
                <div className="sdx-case-body">
                  {label && (
                    <span className="sdx-case-label">
                      <VerifiedTick size={14} check="#0c0d14" />
                      {label}
                    </span>
                  )}
                  <h3>{v.title}</h3>
                  {(v.note || v.days != null) && (
                    <p>
                      {v.note}
                      {v.note && v.days != null ? " · " : ""}
                      {v.days != null ? `${labels.time} ${labels.days(v.days)}` : ""}
                    </p>
                  )}
                  <div className="sdx-case-foot">
                    {v.date && <span>{v.date}</span>}
                    {v.href && (
                      <a href={v.href} target="_blank" rel="noreferrer">
                        {v.handle ?? t.open}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="sdx-cases-more">
          <Link href="/du-an" className="sdx-btn ghost small">{t.more}</Link>
        </div>
      </div>

      {active && (
        <div className="sdx-lb" role="dialog" aria-modal="true" aria-label={active.v.title} onClick={close}>
          <div className="sdx-lb-in" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.img!} alt={active.v.title} />
            <div className="sdx-lb-cap">
              <b>{active.v.title}</b>
              {active.label && <span>{active.label}</span>}
              <em>{(open ?? 0) + 1} / {withImg.length}</em>
            </div>
          </div>
          <button type="button" className="sdx-lb-x" onClick={close} aria-label={t.close}>✕</button>
          {withImg.length > 1 && (
            <>
              <button type="button" className="sdx-lb-nav l" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label={t.prev}>←</button>
              <button type="button" className="sdx-lb-nav r" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label={t.next}>→</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
