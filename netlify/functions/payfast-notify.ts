import {handlePayfastNotification} from "../../lib/payfast-notify";
export default async function handler(req:Request,context:{ip:string}){
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 return handlePayfastNotification(req,context.ip||null);
}
