import Link from "next/link";

export function TenderGenieMark({className = ""}:{className?:string}) {
  return <svg className={className} viewBox="0 0 112 96" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <path fill="#2878ff" d="M10 4h70l-7 20H47L27 92H5l20-68H3z"/>
    <path fill="#22d9ed" d="M80 4l25 25H78z"/>
    <path fill="#119ff4" d="M60 35h45v15H69c-6 0-9 3-11 9l-5 16h31V63h20v14c0 10-6 15-16 15H48c-13 0-18-7-14-20l6-21c3-11 9-16 20-16z"/>
    <path fill="#28e1e7" d="m65 60 7-7 7 7 15-15h11L79 73z"/>
  </svg>;
}

export default function Brand({href="/",className="",slogan=false}:{href?:string;className?:string;slogan?:boolean}) {
  return <Link href={href} className={`tg-logo-lockup ${className}`} aria-label="TenderGenie home">
    <TenderGenieMark className="tg-logo-mark"/>
    <span className="tg-logo-type"><span className="tg-logo-name">Tender<span>Genie</span></span>
      {slogan && <span className="tg-logo-tagline">Bid Smart. Bid Sharp. Bid Early.</span>}
    </span>
  </Link>;
}
