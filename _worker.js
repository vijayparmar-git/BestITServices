// Cloudflare worker: optional owner-authorized Google Business Profile reviews only.
// Contact, quotation and chat submit through a validated server-side security gateway.
const JSON_HEADERS={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'","Strict-Transport-Security":"max-age=31536000","Permissions-Policy":"camera=(), microphone=(), geolocation=()","X-Permitted-Cross-Domain-Policies":"none"};
function respond(status,message,extra={}){return new Response(JSON.stringify({ok:status>=200&&status<300,message,...extra}),{status,headers:JSON_HEADERS})}
const fail=(status,message)=>respond(status,message);
async function fetchWithTimeout(url,options,ms=12000){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),ms);
 try{return await fetch(url,{...options,signal:ac.signal})}finally{clearTimeout(timer)}
}
// Public display of the owner's Google Business Profile reviews is opt-in.
// Do not scrape Google, expose credentials, retain a reviews cache, or proxy
// arbitrary locations. Only activate when the owner has confirmed API access,
// permitted public display, and correct verified listing.
const GBP_PUBLIC_LINK="https://share.google/J2Fke2m6CaxFcdzvw";
function googleProfileURL(value){
  if(!value)return GBP_PUBLIC_LINK;
  try{const url=new URL(value);if(url.protocol==="https:"&&!url.username&&!url.password&&(
     url.hostname==="share.google"||url.hostname==="maps.app.goo.gl"||url.hostname==="g.page"||
     ((url.hostname==="www.google.com"||url.hostname==="maps.google.com"||url.hostname==="google.com")&&url.pathname.startsWith("/maps"))
   ))return url.href;}catch{}
  return GBP_PUBLIC_LINK;
}
const STAR_RATING={ONE:1,TWO:2,THREE:3,FOUR:4,FIVE:5};
async function reviews({request,env}){
  const profileUrl=googleProfileURL(env.GBP_PROFILE_URL);
  if(request.method!=="GET")return methodNotAllowed("GET");
  if(env.GBP_PUBLIC_REVIEWS_ENABLED!=="true"||!env.GBP_CLIENT_ID||!env.GBP_CLIENT_SECRET||!env.GBP_REFRESH_TOKEN||!/^accounts\/\d+\/locations\/\d+$/.test(env.GBP_LOCATION_RESOURCE||"")){
    return respond(200,"Live Google reviews are not connected.",{ready:false,profileUrl});
  }
  if(!await checkRate(env,"REVIEWS_RATE_LIMITER",request))return respond(429,"Please try again shortly.",{ready:false,profileUrl});
  const pageToken=new URL(request.url).searchParams.get("pageToken")||"";
  if(pageToken.length>2048||/[\u0000-\u001f\u007f]/.test(pageToken))return fail(400,"Invalid page token.");
  try{
    // Credentials are Cloudflare secrets, never browser configuration values.
    const grant=new URLSearchParams({client_id:env.GBP_CLIENT_ID,client_secret:env.GBP_CLIENT_SECRET,refresh_token:env.GBP_REFRESH_TOKEN,grant_type:"refresh_token"});
    const auth=await fetchWithTimeout("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json"},body:grant.toString(),redirect:"error"},8000);
    if(!auth.ok)throw Error("OAuth not available");
    const token=await auth.json();if(typeof token.access_token!=="string"||!token.access_token)throw Error("Invalid OAuth response");
    const url=new URL("https://mybusiness.googleapis.com/v4/"+env.GBP_LOCATION_RESOURCE+"/reviews");
    url.searchParams.set("pageSize","12");url.searchParams.set("orderBy","rating desc");
    if(pageToken)url.searchParams.set("pageToken",pageToken);
    const response=await fetchWithTimeout(url.href,{headers:{Authorization:"Bearer "+token.access_token,Accept:"application/json"},redirect:"error"},10000);
    if(!response.ok)throw Error("Google reviews unavailable");
    const data=await response.json();
    if(!Array.isArray(data.reviews)&&data.totalReviewCount!==0)throw Error("Invalid Google response");
    // Public fields only. Preserve Google's review wording, including negative reviews.
    const items=(data.reviews||[]).slice(0,12).filter(r=>Number.isInteger(STAR_RATING[r.starRating])).map(r=>({
      author:r.reviewer?.isAnonymous?"":typeof r.reviewer?.displayName==="string"?r.reviewer.displayName.slice(0,200):"",
      rating:STAR_RATING[r.starRating],
      text:typeof r.comment==="string"?r.comment.slice(0,5000):"",
      date:typeof r.updateTime==="string"?r.updateTime:typeof r.createTime==="string"?r.createTime:""
    }));
    return respond(200,"Google reviews loaded.",{ready:true,profileUrl,items,
      averageRating:typeof data.averageRating==="number"&&data.averageRating>=1&&data.averageRating<=5?data.averageRating:null,
      totalReviewCount:Number.isInteger(data.totalReviewCount)&&data.totalReviewCount>=0?data.totalReviewCount:null,
      nextPageToken:typeof data.nextPageToken==="string"&&data.nextPageToken.length<=2048?data.nextPageToken:""
    });
  }catch{
    // Do not leak upstream responses, account IDs, OAuth tokens or secrets.
    return respond(503,"Google reviews are temporarily unavailable. View the Business Profile directly.",{ready:false,profileUrl});
  }
}

// V4.6: all outbound lead data is validated in the edge worker, not trusted from JavaScript.
const HOSTS = new Set(["bestitservices.in","www.bestitservices.in"]);
const LEAD_TYPES = Object.freeze({home:"Contact",contact:"Contact",quotation:"Quotation",assessment:"Free IT assessment",chat:"Chat",cloud:"Cloud enquiry",security:"Security enquiry",support:"Support"});
const LEAD_SERVICES = Object.freeze({"IT AMC Services":"Managed IT Support","Managed IT & Helpdesk":"Managed IT Support","IT Infrastructure":"Infrastructure","Network & Firewall":"Network & Security","Cybersecurity":"Cybersecurity","Cloud & Hybrid IT":"Cloud & Microsoft 365","Backup & Recovery":"Backup & DR","AI & Automation":"AI & Automation","Web & Digital":"Web & Digital","Email Services":"Other","Identity & Access":"Other","IT Audit & Compliance":"Other","General enquiry":"Other"});
const FIELD_LIMITS = Object.freeze({name:100,company:140,email:254,phone:25,city:80,users:60,message:2500,type:20,service:80,consent:3,_gotcha:200,landingPage:100,utmSource:150,utmMedium:150,utmCampaign:150,utmContent:150,utmTerm:150,turnstileToken:2048});
const MAX_BODY = 16384;
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
function endpoint(env){
  try{
    const u=new URL(env.ENQUIRY_FORM_ENDPOINT||"");
    return u.origin==="https://formspree.io"&&/^\/f\/[a-z0-9]{4,64}$/.test(u.pathname)&&!u.username&&!u.password&&!u.search&&!u.hash?u.href:null;
  }catch{return null}
}
function leadReady(env){
  return typeof env.TURNSTILE_SITE_KEY==="string"&&/^[A-Za-z0-9_-]{10,128}$/.test(env.TURNSTILE_SITE_KEY)&&typeof env.TURNSTILE_SECRET_KEY==="string"&&env.TURNSTILE_SECRET_KEY.length>=10&&!!endpoint(env);
}
function methodNotAllowed(allow){
  return new Response(JSON.stringify({ok:false,message:"Method not allowed."}),{status:405,headers:{...JSON_HEADERS,Allow:allow}});
}
function trustedRequest(request){
  const u=new URL(request.url);
  return u.protocol==="https:"&&HOSTS.has(u.hostname)&&!u.port&&request.headers.get("Origin")===u.origin&&(!request.headers.has("Sec-Fetch-Site")||request.headers.get("Sec-Fetch-Site")==="same-origin");
}
async function boundedJSON(request,max){
  const len=request.headers.get("Content-Length");
  if(len!==null&&(!/^\d+$/.test(len)||Number(len)>max))throw new Error("too-large");
  if(!request.body)throw new Error("invalid");
  const reader=request.body.getReader(),chunks=[];let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;
      if(size>max){await reader.cancel();throw new Error("too-large")}
      chunks.push(value);
    }
  }finally{reader.releaseLock()}
  const bytes=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
function validateLead(body){
  if(!body||typeof body!=="object"||Array.isArray(body))return null;
  for(const [key,value] of Object.entries(body)){
    if(!own(FIELD_LIMITS,key)||typeof value!=="string"||value.length>FIELD_LIMITS[key]||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(value))return null;
    // Only the plain-text message may contain line breaks or tabs.
    if(key!=="message"&&/[\r\n\t]/.test(value))return null;
  }
  const d=Object.create(null);
  for(const key of Object.keys(FIELD_LIMITS))d[key]=String(own(body,key)?body[key]:"").trim();
  if(d._gotcha||d.consent!=="yes"||!own(LEAD_TYPES,d.type)||!own(LEAD_SERVICES,d.service)||d.name.length<2||d.message.length<10||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.email)||! /^(?=.{7,25}$)[+\d ()-]+$/.test(d.phone)||d.phone.replace(/\D/g,"").length<7||d.phone.replace(/\D/g,"").length>15||(!d.company&&d.type!=="chat")||(!d.city&&d.type!=="chat")||!d.turnstileToken)return null;
  // Calculator/UTM fields are plain text. Never accept a visitor-controlled recipient, header, redirect, or URL.
  if(d.landingPage&&!/^\/(?:[a-z0-9-]+(?:\.html)?)?$/i.test(d.landingPage))d.landingPage="/";
  return d;
}
async function checkRate(env,name,request){
  const binding=env[name];if(!binding)return true; // Pages dashboard WAF limits remain required when a binding is unavailable.
  try{const {success}=await binding.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"});return success===true}catch{return false}
}
async function enquiry({request,env}){
  if(request.method!=="POST")return methodNotAllowed("POST");
  if(!trustedRequest(request))return fail(403,"This enquiry must come from the official website.");
  if(!leadReady(env))return fail(503,"Secure enquiry service is not configured. Please email info@techandsupport.com.");
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type")||""))return fail(415,"JSON request required.");
  if(!await checkRate(env,"ENQUIRY_RATE_LIMITER",request))return fail(429,"Too many requests. Please try again later.");
  let body;try{body=await boundedJSON(request,MAX_BODY)}catch(e){return fail(e.message==="too-large"?413:400,"Invalid or oversized request.")}
  const d=validateLead(body);if(!d)return fail(400,"Please check your details, verification and privacy consent.");
  // One-time Turnstile token: site key and hostname are bound to this approved website/action.
  try{
    const check=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:d.turnstileToken});
    const ip=request.headers.get("CF-Connecting-IP");if(ip)check.set("remoteip",ip);
    const verification=await fetchWithTimeout("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:check,redirect:"error",headers:{Accept:"application/json"}},10000);
    const result=await verification.json();
    if(!verification.ok||result.success!==true||result.action!=="enquiry"||result.hostname!==new URL(request.url).hostname)return fail(403,"Security verification failed or expired. Please try again.");
  }catch{return fail(503,"Security verification is temporarily unavailable. Please retry or email our team.")}
  const ref="BIS-"+crypto.randomUUID().replace(/-/g,"").slice(0,12).toUpperCase(),channel=LEAD_TYPES[d.type];
  const mail=new FormData();
  const subject="[Best IT Services] "+channel+" enquiry — "+d.service+" — "+ref;
  const fields={name:d.name,company:d.company,email:d.email,phone:d.phone,requirement:LEAD_SERVICES[d.service],service:d.service,city:d.city,users:d.users,privacy_consent:"Yes",message:d.message,source_website:"https://bestitservices.in",submission_type:channel,reference:ref,landing_page:"https://bestitservices.in"+(d.landingPage||"/"),_gotcha:"",subject,_subject:subject};
  for(const [key,value] of Object.entries({utm_source:d.utmSource,utm_medium:d.utmMedium,utm_campaign:d.utmCampaign,utm_content:d.utmContent,utm_term:d.utmTerm}))if(value)fields[key]=value;
  for(const [key,value] of Object.entries(fields))mail.append(key,value);
  try{
    const res=await fetchWithTimeout(endpoint(env),{method:"POST",headers:{Accept:"application/json"},body:mail,redirect:"error"},15000);
    const result=await res.json();
    if(!res.ok||!result||result.ok!==true||result.error||(Array.isArray(result.errors)&&result.errors.length))return respond(502,"Our enquiry provider did not confirm acceptance. Email our team before retrying.",{reference:ref});
    return respond(200,"Request accepted by Tech and Support's enquiry service.",{reference:ref});
  }catch{return respond(502,"Delivery is unconfirmed. Contact our team with the reference before retrying.",{reference:ref});}
}
function publicConfig({request,env}){
  if(request.method!=="GET")return methodNotAllowed("GET");
  const u=new URL(request.url);
  if(u.protocol!=="https:"||!HOSTS.has(u.hostname)||u.port)return fail(403,"This service is available on the official website.");
  const ready=leadReady(env);return respond(ready?200:503,ready?"Ready":"Secure enquiry service is not configured.",{ready,sitekey:ready?env.TURNSTILE_SITE_KEY:""});
}
// Defense in depth for deployment/control files, dotfiles and accidental source maps.
function privatePath(path){
  let decoded;try{decoded=decodeURIComponent(path)}catch{return true}
  return /(?:^|\/)(?:\.[^/]+|_worker\.js|_routes\.json|_headers|_redirects|wrangler[^/]*\.(?:jsonc?|toml)|node_modules|package(?:-lock)?\.json)(?:\/|$)/i.test(decoded)&&!decoded.startsWith("/.well-known/")||/\.map$/i.test(decoded);
}

export default {async fetch(request,env,ctx){
 const path=new URL(request.url).pathname;
 try{
   if(privatePath(path))return fail(404,"Not found.");
   if(path==="/api/reviews")return await reviews({request,env});
   if(path==="/api/config")return publicConfig({request,env});
   if(path==="/api/enquiry")return await enquiry({request,env});
   if(path==="/api/challenge")return fail(410,"Please refresh the website to use the updated contact form.");
   if(path==="/api"||path.startsWith("/api/"))return fail(404,"API route not found");
   return env.ASSETS.fetch(request);
 }catch{return fail(503,"Service temporarily unavailable.");}
}};
