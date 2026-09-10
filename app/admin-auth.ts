import {env} from 'cloudflare:workers';
import {cookies} from 'next/headers';
import {getChatGPTUser} from './chatgpt-auth';
const COOKIE='twins_admin_session',encoder=new TextEncoder();
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const equal=(a:string,b:string)=>{if(a.length!==b.length)return false;let value=0;for(let i=0;i<a.length;i++)value|=a.charCodeAt(i)^b.charCodeAt(i);return value===0};
async function hmac(value:string){const key=await crypto.subtle.importKey('raw',encoder.encode(env.ADMIN_SESSION_SECRET||''),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,encoder.encode(value)))}
export async function getAllowedAdmin(){const user=await getChatGPTUser();if(!user)return null;const allowed=(env.ADMIN_ALLOWED_EMAILS||'seedy@sites.test').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);return allowed.includes(user.email.toLowerCase())?user:null}
export async function getAdmin(){const user=await getAllowedAdmin();if(!user||!env.ADMIN_PASSWORD_HASH||!env.ADMIN_SESSION_SECRET)return null;const token=(await cookies()).get(COOKIE)?.value;if(!token)return null;const[payload,signature]=token.split('.');if(!payload||!signature||!equal(await hmac(payload),signature))return null;try{const data=JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/')));return data.userId===user.userId&&data.exp>Date.now()?user:null}catch{return null}}
export async function createAdminSession(userId:string){const payload=btoa(JSON.stringify({userId,exp:Date.now()+8*60*60*1000})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return `${payload}.${await hmac(payload)}`}
export async function verifyPassword(password:string){const parts=(env.ADMIN_PASSWORD_HASH||'').split('$');if(parts.length!==4||parts[0]!=='pbkdf2_sha256')return false;const iterations=Number(parts[1]);if(!Number.isInteger(iterations)||iterations<100000||iterations>1000000)return false;const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);const result=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(parts[2]),iterations},key,256);return equal(hex(result),parts[3])}
export const adminCookie={name:COOKIE,path:'/',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,maxAge:8*60*60};
