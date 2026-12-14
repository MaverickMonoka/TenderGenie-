export function closingDate(s:string,usDate=false,now=Date.now()){
 const months=["january","february","march","april","may","june","july","august","september","october","november","december"];
 const words=s.match(/\b(\d{1,2})\s+([a-z]{3,9})\s+(20\d{2})\s*(?:at|@|,|-|time:)?\s*(\d{1,2})[:h](\d{2})\s*(am|pm)?/i);
 const numeric=s.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2})\s*(?:at|@|,|-)?\s*(\d{1,2})[:h](\d{2})\s*(am|pm)?/i);
 const m=words||numeric;if(!m)return null;
 const day=words?+m[1]:+(usDate?m[2]:m[1]),month=words?months.findIndex(x=>x.startsWith(m[2].toLowerCase()))+1:+(usDate?m[1]:m[2]),year=+m[3];let h=+m[4];
 if(m[6]){if(h<1||h>12)return null;h=h%12+(m[6].toLowerCase()==="pm"?12:0);}
 if(h>23||+m[5]>59||month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate())return null;
 const d=new Date(Date.UTC(year,month-1,day,h-2,+m[5]));return d.getTime()>now?d.toISOString():null;
}
