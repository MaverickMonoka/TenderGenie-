// Proposed pilot tariff: R450 service base + R5/km driven (round trip).
export const BASE_FEE_CENTS=45000;
export function roadDistanceQuote(oneWayMetres:number){
 if(!Number.isSafeInteger(oneWayMetres)||oneWayMetres<0||oneWayMetres>300000)throw new Error("Enter a valid one-way driving distance up to 300 km.");
 const totalCents=BASE_FEE_CENTS+oneWayMetres;
 const platformCents=Math.round(totalCents*.2);
 return {totalCents,platformCents,representativeCents:totalCents-platformCents,oneWayKm:oneWayMetres/1000,roundTripKm:oneWayMetres/500};
}
export function aerialKm(a:{lat:number;lon:number},b:{lat:number;lon:number}){
 const rad=(x:number)=>x*Math.PI/180;
 const deltaLat=rad(b.lat-a.lat),deltaLon=rad(b.lon-a.lon);
 const v=Math.sin(deltaLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(deltaLon/2)**2;
 return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,v))));
}

export type CoverageCandidate = {id:string;verification_status:string;service_radius_km:number;base_latitude:number|null;base_longitude:number|null};
type CoveragePoint={lat:number;lon:number};
const validPoint=(point:CoveragePoint)=>Number.isFinite(point.lat)&&point.lat>=-90&&point.lat<=90&&Number.isFinite(point.lon)&&point.lon>=-180&&point.lon<=180;
/** Straight-line lower bound is only a cheap coverage screen, never the quote distance. */
export function rankCoverageCandidates<T extends CoverageCandidate>(candidates:T[],venue:CoveragePoint|null){
 if(venue&&!validPoint(venue))return [];
 return candidates.flatMap(r=>{
   if(r.verification_status!=="verified"||r.base_latitude===null||r.base_longitude===null||!Number.isFinite(r.service_radius_km)||r.service_radius_km<1||r.service_radius_km>300)return [];
   const base={lat:r.base_latitude,lon:r.base_longitude};
   if(!validPoint(base))return [];
   const d=venue?aerialKm(base,venue):null;
   if(d!==null&&d>r.service_radius_km)return [];
   return [{r,d}];
 }).sort((a,b)=>(a.d??Infinity)-(b.d??Infinity)||a.r.id.localeCompare(b.r.id));
}
