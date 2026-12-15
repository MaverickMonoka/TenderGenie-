export function simulateCommercial(v:string[]){
 const a=v.map(Number);
 if(v.length!==7||v.some(x=>!x.trim()||!Number.isFinite(Number(x))||Number(x)<0)||!Number.isInteger(a[4])||a[4]<1||a[4]>120||!Number.isInteger(a[5])||a[5]>120||a[6]>100)return null;
 const cost=(a[0]+a[1])*(1+a[3]/100),price=cost*(1+a[2]/100),duration=a[4],lag=a[5];
 if(!Number.isFinite(cost)||!Number.isFinite(price))return null;
 let balance=0,peak=0;
 const rows:{month:number;out:number;income:number;balance:number}[]=[];
 for(let m=1;m<=duration+lag;m++){const out=m<=duration?cost/duration:0;const income=m>lag&&m<=duration+lag?price/duration*(1-a[6]/100):0;balance-=out;peak=Math.max(peak,-balance);balance+=income;rows.push({month:m,out,income,balance});}
 return {cost,price,peak,retention:price*a[6]/100,surplus:price-cost,rows};
}
