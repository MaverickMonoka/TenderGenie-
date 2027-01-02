import Link from "next/link";

export default function Brand({href="/",className=""}:{href?:string;className?:string}) {
  return <Link href={href} className={`tg-logo tb-brand ${className}`} aria-label="TenderBoss home">
    <span className="tb-brand-symbol" aria-hidden="true"><span className="tb-brand-t">T</span><span className="tb-brand-b">B</span></span>
    <span className="tb-brand-word" aria-hidden="true">Tender<span>Boss</span></span>
  </Link>;
}
