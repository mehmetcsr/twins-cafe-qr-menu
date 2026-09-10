import {adminCookie} from '../../../admin-auth';
export async function GET(req:Request){return new Response(null,{status:303,headers:{location:new URL('/',req.url).toString(),'set-cookie':`${adminCookie.name}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${adminCookie.secure?'; Secure':''}`}})}
