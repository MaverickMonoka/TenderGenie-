import Image from "next/image";
import Link from "next/link";

export default function Brand({href="/",className=""}:{href?:string;className?:string}) {
  return <Link href={href} className={`tg-logo ${className}`} aria-label="TenderGenie home">
    <Image src="/tendergenie-wordmark.png" alt="TenderGenie" width={2172} height={724} priority className="tg-logo-image" />
  </Link>;
}
