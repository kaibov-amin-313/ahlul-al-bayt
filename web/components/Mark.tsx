import { HAQQ, haqqSvg, SITE, SITE_SMALL, HAQQ_SMALL, siteSvg } from "@/lib/marks";
export default function Mark({ kind = "site", small = false, className = "" }: { kind?: "site" | "haqq"; small?: boolean; className?: string }) {
  const html = kind === "site" ? siteSvg(small ? SITE_SMALL : SITE) : haqqSvg(small ? HAQQ_SMALL : HAQQ);
  return <svg viewBox="-52 -52 104 104" fill="currentColor" color="#e3bd6b" aria-hidden="true" className={`logo ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
