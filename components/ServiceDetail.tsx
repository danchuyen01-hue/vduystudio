"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getPlatform, getPlatforms, PriceRow } from "@/lib/services";
import { IPhone, DEFAULT_PROJECTS } from "@/components/premiumKit";
import SubFooter3 from "@/components/v3/ui/SubFooter3";
import PlatformMark from "@/components/v3/ui/PlatformMark";
import VerifiedTick from "@/components/v3/ui/VerifiedTick";
import Icon3 from "@/components/v3/ui/Icon3";
import type { Icon3DName } from "@/lib/homeCopy";
import { projectLabels, toView } from "@/components/v3/chapters/projects/model";
import { localizeVi } from "@/lib/v3/format";
import "@/app/styles/v3-sub.css";
import "@/app/styles/v3-service.css";
import { useLang } from "@/lib/i18n";
import { fetchPricing, fetchAllProjects, DbProject } from "@/lib/data";
import { useContact } from "@/lib/useContact";

// Dự án cùng nền tảng (instagram-threads ~ instagram).
function matchPlatform(p: DbProject, slug: string): boolean {
  if (!p.platform) return false;
  if (p.platform === slug) return true;
  return slug === "instagram-threads" && p.platform === "instagram";
}

const TX = {
  vi: {
    allServices: "← Tất cả dịch vụ",
    eyebrow: (n: number) => `Dịch vụ · ${String(n).padStart(2, "0")} hạng mục`,
    serif: "Uy tín được xác minh.",
    getQuote: "Nhận báo giá qua Zalo",
    viewPricing: "Xem bảng giá ↓",
    factFast: "Xử lý nhanh từ",
    factWarranty: "Bảo hành đến",
    factCount: "Hạng mục dịch vụ",
    day: (n: number) => `${n} ngày`,
    month: (n: number) => `${n} tháng`,
    catTag: "Hạng mục",
    catTitle: "Chi tiết dịch vụ",
    catSerif: "làm đúng chính sách nền tảng",
    popular: "Phổ biến nhất",
    priceTag: "Bảng giá",
    priceTitle: "Báo giá & thời gian",
    priceSerif: "minh bạch, cam kết bằng văn bản",
    thDuration: "Thời gian",
    thWarranty: "Bảo hành",
    thPrice: "Giá",
    ask: "Hỏi giá gói này →",
    priceNote: "* Giá cụ thể phụ thuộc hiện trạng tài khoản. Liên hệ để nhận báo giá chính xác và cam kết bằng văn bản.",
    processTag: "Quy trình",
    processTitle: "4 bước làm việc",
    processSerif: "minh bạch từng bước",
    projectsTag: "Dự án liên quan",
    projectsTitle: "Kết quả đã triển khai",
    faqTag: "FAQ",
    faqTitle: "Câu hỏi thường gặp",
    faqMore: "Chưa thấy câu trả lời bạn cần?",
    faqChat: "Chat Zalo với chuyên viên",
    othersTag: "Nền tảng khác",
    othersTitle: "Bạn cũng có thể quan tâm",
    handle: "@thuonghieu.cuaban",
    brand: "Thương hiệu của bạn",
    statusWork: "Đang xử lý",
    statusDone: "Đã xác minh",
    statusDoneWeb: "Đã go-live",
    statusDonePress: "Đã xuất bản",
    followers: "Follower",
    likes: "Lượt thích",
    posts: "Bài viết",
    pressMast: "BÁO ĐIỆN TỬ",
    pressHead: "Thương hiệu của bạn lên trang nhất",
  },
  en: {
    allServices: "← All services",
    eyebrow: (n: number) => `Services · ${String(n).padStart(2, "0")} offerings`,
    serif: "Credibility, verified.",
    getQuote: "Get a quote on Zalo",
    viewPricing: "View pricing ↓",
    factFast: "Turnaround from",
    factWarranty: "Warranty up to",
    factCount: "Service offerings",
    day: (n: number) => `${n} day${n > 1 ? "s" : ""}`,
    month: (n: number) => `${n} months`,
    catTag: "Services",
    catTitle: "What we do",
    catSerif: "strictly within platform policy",
    popular: "Most popular",
    priceTag: "Pricing",
    priceTitle: "Pricing & timeline",
    priceSerif: "transparent, committed in writing",
    thDuration: "Timeline",
    thWarranty: "Warranty",
    thPrice: "Price",
    ask: "Ask about this →",
    priceNote: "* Final pricing depends on your account's current state. Contact us for an exact quote with a written commitment.",
    processTag: "Process",
    processTitle: "4 steps",
    processSerif: "transparent at every stage",
    projectsTag: "Related projects",
    projectsTitle: "Delivered results",
    faqTag: "FAQ",
    faqTitle: "Frequently asked questions",
    faqMore: "Didn't find your answer?",
    faqChat: "Chat with a specialist on Zalo",
    othersTag: "Other platforms",
    othersTitle: "You may also need",
    handle: "@yourbrand",
    brand: "Your brand",
    statusWork: "In progress",
    statusDone: "Verified",
    statusDoneWeb: "Live",
    statusDonePress: "Published",
    followers: "Followers",
    likes: "Likes",
    posts: "Posts",
    pressMast: "DAILY NEWS",
    pressHead: "Your brand makes the front page",
  },
};

// Chữ + nền cho phần đặt chữ lên màu nhấn: nền sáng (cyan, vàng) dùng chữ đen; nền tối dùng chữ trắng trên màu nhấn
// đã tối đi 22% — đạt tương phản ≥ 4.5:1 cho mọi nền tảng.
function onAccent(hex: string): { fg: string; bg: string } {
  const h = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lin = rgb.map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  if (lum > 0.35) return { fg: "#04101a", bg: hex };
  const dark = rgb.map((v) => Math.round(v * 0.78));
  return { fg: "#fff", bg: `rgb(${dark.join(",")})` };
}

// Icon cho từng hạng mục theo từ khoá tiêu đề.
function serviceIcon(title: string, slug: string): Icon3DName {
  const t = title.toLowerCase();
  if (/tích xanh|verif/.test(t)) return "verify";
  if (/livestream/.test(t)) return "megaphone";
  if (/giỏ hàng|shop|bán hàng|e-?commerce/.test(t)) return "growth";
  if (/mở khóa|unlock|khôi phục|recover/.test(t)) return "unlock";
  if (/báo|press|booking/.test(t)) return "press";
  if (/pr|seo|content/.test(t)) return "megaphone";
  if (/phần mềm|software|tool|công cụ/.test(t)) return "shield";
  if (slug === "website") return "website";
  return "verify";
}

// "7–15 ngày" → [7, 15]; "24h" → [1, 1]; không có số → null.
function parseDays(s: string): [number, number] | null {
  const nums = (s.match(/\d+/g) || []).map(Number);
  if (!nums.length) return null;
  const isHours = /\bh\b|giờ|hour/i.test(s);
  const conv = (n: number) => (isHours ? Math.max(1, Math.ceil(n / 24)) : n);
  return [conv(nums[0]), conv(nums[nums.length - 1])];
}
function parseMonths(s: string): number | null {
  const m = s.match(/(\d+)\s*(tháng|month)/i);
  return m ? Number(m[1]) : null;
}

// Ghép hàng giá với hạng mục theo 2 từ đầu tiêu đề (bảng giá admin có thể khác thứ tự).
function findPrice(title: string, rows: PriceRow[]): PriceRow | undefined {
  const key = title.toLowerCase().split(/\s+/).slice(0, 2).join(" ");
  return rows.find((r) => r.service.toLowerCase().startsWith(key));
}

// Hiện dần khi cuộn tới — chỉ ẩn trước khi JS chạy được (root có class sdx-js).
function useReveal(root: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("sdx-js");
    const items = el.querySelectorAll<HTMLElement>("[data-rv]:not(.is-in)");
    if (!("IntersectionObserver" in window)) {
      items.forEach((i) => i.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  });
}

// Thẻ "xác minh trực tiếp" ở hero: chạy qua 4 bước quy trình rồi bật dấu tích.
function LiveCard({ slug, steps, t }: { slug: string; steps: string[]; t: (typeof TX)["vi"] }) {
  const total = steps.length + 1; // bước cuối = hoàn tất
  const [i, setI] = useState(total - 1);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setI(0);
    const id = window.setInterval(() => setI((v) => (v + 1) % (total + 1)), 1500);
    return () => window.clearInterval(id);
  }, [total]);
  const step = Math.min(i, total - 1);
  const done = step === total - 1;
  const doneLabel = slug === "website" ? t.statusDoneWeb : slug === "bao-chi" ? t.statusDonePress : t.statusDone;

  return (
    <div className={`sdx-live ${done ? "is-done" : ""}`} aria-hidden>
      <div className="sdx-live-glow" />
      <div className="sdx-live-card">
        <div className="sdx-live-top">
          <span className="sdx-live-dot" />
          <span className="sdx-mono">VDUYSTUDIO · LIVE</span>
          <span className={`sdx-live-pill ${done ? "ok" : ""}`}>{done ? doneLabel : t.statusWork}</span>
        </div>

        {slug === "bao-chi" ? (
          <div className="sdx-live-press">
            <div className="sdx-live-mast">{t.pressMast}</div>
            <div className="sdx-live-headline">{t.pressHead}</div>
            <div className="sdx-live-lines"><i /><i /><i style={{ width: "70%" }} /></div>
            <div className="sdx-live-img" />
          </div>
        ) : slug === "website" ? (
          <div className="sdx-live-web">
            <div className="sdx-live-bar"><b /><b /><b /><span>yourbrand.vn</span></div>
            <div className="sdx-live-webhero"><i /><i style={{ width: "55%" }} /><em /></div>
            <div className="sdx-live-webgrid"><i /><i /><i /></div>
          </div>
        ) : (
          <div className="sdx-live-profile">
            <div className="sdx-live-avatar"><PlatformMark platform={slug} size={40} /></div>
            <div className="sdx-live-name">
              {t.brand}
              <span className="sdx-live-tick"><VerifiedTick size={20} /></span>
            </div>
            <div className="sdx-live-handle">{t.handle}</div>
            <div className="sdx-live-stats">
              <div><b>128</b><span>{t.posts}</span></div>
              <div><b>1,2Tr</b><span>{t.followers}</span></div>
              <div><b>48,6Tr</b><span>{t.likes}</span></div>
            </div>
          </div>
        )}

        <ol className="sdx-live-steps">
          {steps.map((s, k) => (
            <li key={k} className={k < step ? "past" : k === step ? "now" : ""}>
              <span className="sdx-live-n">{k < step || done ? "✓" : k + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <div className="sdx-live-progress"><span style={{ width: `${(step / (total - 1)) * 100}%` }} /></div>
      </div>
    </div>
  );
}

export default function ServiceDetail({ slug }: { slug: string }) {
  const { lang } = useLang();
  const t = TX[lang];
  const contact = useContact();
  const platform = getPlatform(slug, lang) ?? getPlatform(slug, "vi")!;
  const others = getPlatforms(lang).filter((p) => p.slug !== platform.slug);
  const rootRef = useRef<HTMLDivElement>(null);

  // Dự án thật từ DB theo nền tảng — không có thì ẩn cả mục.
  const [dbProjects, setDbProjects] = useState<DbProject[] | null>(null);
  useEffect(() => {
    let mounted = true;
    fetchAllProjects().then((d) => mounted && setDbProjects(d));
    return () => { mounted = false; };
  }, []);
  const projects: DbProject[] = (dbProjects ?? []).filter((p) => matchPlatform(p, platform.slug)).slice(0, 3);

  // Bảng giá: admin nhập trong DB thì ưu tiên, chưa có thì dùng mặc định.
  const [pricing, setPricing] = useState<PriceRow[]>(platform.pricing);
  useEffect(() => {
    let mounted = true;
    setPricing(platform.pricing);
    fetchPricing(slug).then((rows) => {
      if (!mounted || !rows) return;
      const contactPrice = lang === "en" ? "Contact for quote" : "Liên hệ báo giá";
      setPricing(
        rows.map((r) => ({
          service: localizeVi(r.service, lang),
          duration: localizeVi(r.duration, lang) || "—",
          warranty: localizeVi(r.warranty, lang) || "—",
          price: r.price || contactPrice,
        }))
      );
    });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, lang]);

  useReveal(rootRef);

  // Số liệu nhanh ở hero, tính từ bảng giá.
  const facts = useMemo(() => {
    const days = pricing.map((r) => parseDays(r.duration)).filter(Boolean) as [number, number][];
    const months = pricing.map((r) => parseMonths(r.warranty)).filter((m): m is number => m != null);
    const out: { v: string; l: string }[] = [];
    if (days.length) out.push({ v: t.day(Math.min(...days.map((d) => d[0]))), l: t.factFast });
    if (months.length) out.push({ v: t.month(Math.max(...months)), l: t.factWarranty });
    out.push({ v: String(platform.services.length).padStart(2, "0"), l: t.factCount });
    return out;
  }, [pricing, platform.services.length, t]);
  const maxDays = Math.max(1, ...pricing.map((r) => parseDays(r.duration)?.[1] ?? 0));

  const acc = onAccent(platform.accent);
  const bigName = platform.short.replace(/\s*\/\s*/g, " / ");
  const marquee = [...platform.services.map((s) => s.title), t.serif.replace(/\.$/, "")];

  return (
    <div
      ref={rootRef}
      className="v3-sub-page sdx"
      style={{
        ["--accent" as string]: platform.accent,
        ["--on-accent" as string]: acc.fg,
        ["--accent-solid" as string]: acc.bg,
      }}
    >
      {/* ───────── HERO ───────── */}
      <header className="sdx-hero">
        <div className="sdx-hero-bg" aria-hidden>
          <div className="sdx-hero-grid" />
          <div className="sdx-hero-orb a" />
          <div className="sdx-hero-orb b" />
        </div>
        <div className="sdx-wrap sdx-hero-in">
          <div className="sdx-hero-copy">
            <Link href="/#services" className="sdx-crumb">{t.allServices}</Link>
            <div className="sdx-eyebrow"><span className="sdx-live-dot" />{t.eyebrow(platform.services.length)}</div>
            <h1 className="sdx-h1">
              <span className="sdx-h1-big" data-len={bigName.length > 6 ? "long" : "short"}>{bigName}</span>
              <span className="sdx-h1-serif">{t.serif}</span>
            </h1>
            <p className="sdx-lead">{platform.tagline}</p>
            <div className="sdx-ctas">
              <a href={contact.zalo} target="_blank" rel="noreferrer" className="sdx-btn">{t.getQuote}</a>
              <a href="#bang-gia" className="sdx-btn ghost">{t.viewPricing}</a>
            </div>
            <dl className="sdx-facts">
              {facts.map((f) => (
                <div key={f.l}><dt>{f.l}</dt><dd>{f.v}</dd></div>
              ))}
            </dl>
          </div>
          <LiveCard slug={slug} steps={platform.process.map((p) => p.title)} t={t} />
        </div>
      </header>

      {/* ───────── MARQUEE ───────── */}
      <div className="sdx-marquee" aria-hidden>
        <div className="sdx-marquee-track">
          {[0, 1, 2, 3].map((k) => (
            <span key={k}>
              {marquee.map((m, j) => (<span key={j}><b>{m}</b><i>✦</i></span>))}
            </span>
          ))}
        </div>
      </div>

      {/* ───────── SERVICES ───────── */}
      <section className="sdx-sec cream">
        <div className="sdx-wrap">
          <div className="sdx-head" data-rv>
            <div className="sdx-tag">{t.catTag}</div>
            <h2 className="sdx-h2">{t.catTitle}</h2>
            <p className="sdx-h2-serif">{t.catSerif}</p>
          </div>
          <div className={`sdx-bento n${platform.services.length}`}>
            {platform.services.map((s, i) => {
              const row = findPrice(s.title, pricing);
              return (
                <article className={`sdx-card ${i === 0 ? "feat" : ""}`} key={i} data-rv style={{ ["--d" as string]: `${i * 80}ms` }}>
                  <div className="sdx-card-top">
                    <span className="sdx-card-ic"><Icon3 name={serviceIcon(s.title, slug)} size={i === 0 ? 30 : 24} /></span>
                    <span className="sdx-card-num">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  {i === 0 && <span className="sdx-badge"><VerifiedTick size={14} check="#0c0d14" />{t.popular}</span>}
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                  {row && (
                    <div className="sdx-card-meta">
                      {row.duration !== "—" && <span>⏱ {row.duration}</span>}
                      {row.warranty !== "—" && <span>🛡 {row.warranty}</span>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── PRICING ───────── */}
      <section className="sdx-sec night" id="bang-gia">
        <div className="sdx-wrap">
          <div className="sdx-head" data-rv>
            <div className="sdx-tag">{t.priceTag}</div>
            <h2 className="sdx-h2">{t.priceTitle}</h2>
            <p className="sdx-h2-serif">{t.priceSerif}</p>
          </div>
          <div className="sdx-prices">
            {pricing.map((row, i) => {
              const d = parseDays(row.duration);
              return (
                <div className="sdx-ticket" key={i} data-rv style={{ ["--d" as string]: `${i * 80}ms` }}>
                  <div className="sdx-ticket-head">
                    <span className="sdx-mono">#{String(i + 1).padStart(2, "0")}</span>
                    <h3>{row.service}</h3>
                  </div>
                  <div className="sdx-ticket-row">
                    <span>{t.thDuration}</span><b>{row.duration}</b>
                  </div>
                  <div className="sdx-ticket-bar"><span style={{ width: d ? `${Math.max(12, (d[1] / maxDays) * 100)}%` : "100%" }} /></div>
                  <div className="sdx-ticket-row">
                    <span>{t.thWarranty}</span><b>{row.warranty}</b>
                  </div>
                  <div className="sdx-ticket-cut" />
                  <div className="sdx-ticket-price">
                    <span>{t.thPrice}</span>
                    <strong>{row.price}</strong>
                  </div>
                  <a href={contact.zalo} target="_blank" rel="noreferrer" className="sdx-ticket-cta">{t.ask}</a>
                </div>
              );
            })}
          </div>
          <p className="sdx-note">{t.priceNote}</p>
        </div>
      </section>

      {/* ───────── PROCESS ───────── */}
      <section className="sdx-sec cream">
        <div className="sdx-wrap">
          <div className="sdx-head" data-rv>
            <div className="sdx-tag">{t.processTag}</div>
            <h2 className="sdx-h2">{t.processTitle}</h2>
            <p className="sdx-h2-serif">{t.processSerif}</p>
          </div>
          <ol className="sdx-steps" data-rv>
            {platform.process.map((step, i) => (
              <li className="sdx-step" key={i} style={{ ["--d" as string]: `${i * 140}ms` }}>
                <span className="sdx-step-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="sdx-step-dot">{i === platform.process.length - 1 ? <VerifiedTick size={22} /> : null}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── PROJECTS ───────── */}
      {projects.length > 0 && (
        <section className="sdx-sec night">
          <div className="sdx-wrap">
            <div className="sdx-head" data-rv>
              <div className="sdx-tag">{t.projectsTag}</div>
              <h2 className="sdx-h2">{t.projectsTitle}</h2>
            </div>
            <div className="sdx-projects">
              {projects.map((pj, i) => {
                const v = toView(pj, lang, i);
                const body = (
                  <>
                    <IPhone src={v.image} fallback={DEFAULT_PROJECTS[i]?.image_url} alt={v.title} size="sm" />
                    <div className="sdx-project-body">
                      <h3>{v.title}</h3>
                      <span className="sdx-project-handle">{v.handle ?? v.note ?? " "}</span>
                      {v.outcome && (
                        <span className="sdx-project-result">
                          <VerifiedTick size={16} check="#0c0d14" />
                          <span>{v.outcome}{v.days != null ? <em> · {projectLabels(lang).days(v.days)}</em> : null}</span>
                        </span>
                      )}
                    </div>
                  </>
                );
                return v.href ? (
                  <a className="sdx-project is-link" key={v.id} href={v.href} target="_blank" rel="noreferrer" data-rv>{body}</a>
                ) : (
                  <div className="sdx-project" key={v.id} data-rv>{body}</div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ───────── FAQ ───────── */}
      <section className={`sdx-sec ${projects.length > 0 ? "cream" : "night"}`}>
        <div className="sdx-wrap sdx-faq-grid">
          <div className="sdx-head sticky" data-rv>
            <div className="sdx-tag">{t.faqTag}</div>
            <h2 className="sdx-h2">{t.faqTitle}</h2>
            <p className="sdx-faq-more">{t.faqMore}</p>
            <a href={contact.zalo} target="_blank" rel="noreferrer" className="sdx-btn small">{t.faqChat}</a>
          </div>
          <div className="sdx-faq">
            {platform.faq.map((f, i) => (
              <details className="sdx-faq-item" key={i} open={i === 0} data-rv>
                <summary>
                  <span className="sdx-mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="sdx-faq-q">{f.q}</span>
                  <span className="sdx-faq-plus" aria-hidden />
                </summary>
                <div className="sdx-faq-a">{f.a}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── OTHER PLATFORMS ───────── */}
      <section className={`sdx-sec ${projects.length > 0 ? "night" : "cream"}`}>
        <div className="sdx-wrap">
          <div className="sdx-head" data-rv>
            <div className="sdx-tag">{t.othersTag}</div>
            <h2 className="sdx-h2">{t.othersTitle}</h2>
          </div>
          <div className="sdx-others">
            {others.map((o, i) => (
              <Link
                href={`/dich-vu/${o.slug}`}
                key={o.slug}
                className="sdx-other"
                data-rv
                style={{ ["--oc" as string]: o.accent, ["--d" as string]: `${i * 70}ms` }}
              >
                <span className="sdx-other-mark"><PlatformMark platform={o.slug} size={36} /></span>
                <b>{o.name}</b>
                <span className="sdx-other-tag">{o.tagline}</span>
                <span className="sdx-other-arrow" aria-hidden>↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SubFooter3 />
    </div>
  );
}
