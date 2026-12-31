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
