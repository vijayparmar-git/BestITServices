(() => {
  "use strict";
  if(window.__BIS_SITE_INITIALIZED__)return;
  window.__BIS_SITE_INITIALIZED__=true;
  // Public settings (analytics IDs and Google Business link). No secret values.
/* Public IDs only. No API keys, webhook URLs or secrets. */
window.BIS_CONFIG = {
 googleBusinessProfileUrl: "https://share.google/J2Fke2m6CaxFcdzvw",
 ga4MeasurementId: "", googleTagManagerId: "", googleAdsId: "", googleAdsLeadLabel: "",
 metaPixelId: "", linkedInPartnerId: "", linkedInConversionId: ""
};

  const $ = (s,root=document)=>root.querySelector(s);
  const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
  // Recover a responsive hero if a previously cached/partial deployment lacks a small candidate.
  const recoverResponsiveHero=img=>{
    if(!(img instanceof HTMLImageElement)||img.dataset.recovered==="true")return;
    const source=img.closest("picture")?.querySelector("source[data-fallback-src]");
    if(!source||!window.matchMedia(source.media).matches)return;
    img.dataset.recovered="true";
    source.removeAttribute("sizes");
    source.srcset=source.dataset.fallbackSrc;
  };
  document.addEventListener("error",event=>recoverResponsiveHero(event.target),true);
  $$("picture img").forEach(img=>{if(img.complete&&!img.naturalWidth)recoverResponsiveHero(img);});
  // V4.5: recover an image once if a relative URL or stale edge-cache response fails.
  const recoverLocalPhoto=img=>{
    if(location.protocol!=="https:"&&location.protocol!=="http:")return;
    if(!(img instanceof HTMLImageElement)||img.dataset.assetRetried==="true")return;
    const original=img.getAttribute("src");
    if(!original||!/^\/?images\/[a-zA-Z0-9._/-]+$/.test(original))return;
    img.dataset.assetRetried="true";
    const picture=img.closest("picture");
    if(picture)picture.querySelectorAll("source").forEach(s=>s.removeAttribute("srcset"));
    img.removeAttribute("srcset");
    img.src="/"+original.replace(/^\//,"")+"?v=4.7";
  };
  document.addEventListener("error",e=>{
    if(e.target instanceof HTMLImageElement)queueMicrotask(()=>{if(e.target.complete&&!e.target.naturalWidth)recoverLocalPhoto(e.target);});
  },true);
  $$("img").forEach(img=>{if(img.complete&&!img.naturalWidth)recoverLocalPhoto(img);});
  const config=window.BIS_CONFIG||{};
  const offline=location.protocol==="file:";
  if(offline)$$("a[data-local-href]").forEach(a=>{a.href=a.dataset.localHref});
  const pageName=location.pathname.split("/").pop().replace(/\.html$/i,"");
  const cleanPage=offline?"/"+(pageName==="index"?"":pageName):location.pathname;
  const servicePages=new Set(["it-amc","managed-it-support","it-infrastructure","network-security","cybersecurity","email-services","cloud","identity-access","backup-recovery","ai-automation","web-digital","it-audit-compliance"]);
  const readStore=(key)=>{try{return localStorage.getItem(key)}catch{return null}};
  const writeStore=(key,v)=>{try{localStorage.setItem(key,v)}catch{}};
  const SESSION_KEY="bis_campaign_v1";
  const campaignKeys=["utm_source","utm_medium","utm_campaign","utm_content","utm_term"];
  const query=new URLSearchParams(location.search);
  let campaign={}; try{const saved=JSON.parse(sessionStorage.getItem(SESSION_KEY)||"{}");for(const key of campaignKeys){if(saved&&typeof saved[key]==="string")campaign[key]=saved[key].slice(0,150)}}catch{}
  if(campaignKeys.some(k=>query.has(k))){
    campaign={};campaignKeys.forEach(k=>{const v=query.get(k);if(v)campaign[k]=v.slice(0,150)});
    try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(campaign))}catch{}
  }
  const navToggle=$(".nav-toggle"),nav=$("#nav");
  const closeNav=()=>{nav?.classList.remove("open");navToggle?.setAttribute("aria-expanded","false");navToggle?.setAttribute("aria-label","Open navigation")};
  navToggle?.addEventListener("click",()=>{const opened=nav.classList.toggle("open");navToggle.setAttribute("aria-expanded",String(opened));navToggle.setAttribute("aria-label",opened?"Close navigation":"Open navigation")});
  nav?.addEventListener("click",e=>{if(e.target.closest("a"))closeNav()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeNav()});
  let analyticsLoaded=false,analyticsEnabled=false;
  let trafficChannel="direct_or_unknown";
  function classifyTraffic(){
    if(campaignKeys.some(k=>query.has(k)))return "tagged_campaign";
    try{
      const ref=new URL(document.referrer);
      if(ref.origin===location.origin)return sessionStorage.getItem("bis_traffic_channel")||"direct_or_unknown";
      if(/(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|copilot\.microsoft\.com|gemini\.google\.com|you\.com)$/.test(ref.hostname))return "ai_search_referral";
      if(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|brave\.com)$/.test(ref.hostname))return "organic_search";
      return "referral";
    }catch{return "direct_or_unknown";}
  }
  const hasAnalytics=()=>[config.ga4MeasurementId,config.googleAdsId,config.googleTagManagerId,config.metaPixelId,config.linkedInPartnerId].some(Boolean);
  const track=(event,params={})=>{
    if(!analyticsEnabled)return;
    params={...params,traffic_channel:trafficChannel};
    if(typeof window.gtag==="function")window.gtag("event",event,params);
    if(config.googleTagManagerId&&Array.isArray(window.dataLayer))window.dataLayer.push({event:"bis_"+event,...params});
    if(event==="form_submit_success"){
      if(config.googleAdsId&&config.googleAdsLeadLabel&&window.gtag)window.gtag("event","conversion",{send_to:config.googleAdsId+"/"+config.googleAdsLeadLabel});
      if(window.fbq)window.fbq("track","Lead");
      if(window.lintrk&&config.linkedInConversionId)window.lintrk("track",{conversion_id:Number(config.linkedInConversionId)});
    }
  };
  function enableAnalytics(){
    if(offline||!hasAnalytics())return;
    analyticsEnabled=true;
    trafficChannel=classifyTraffic();try{sessionStorage.setItem("bis_traffic_channel",trafficChannel)}catch{}
    if(analyticsLoaded){if(config.ga4MeasurementId)window["ga-disable-"+config.ga4MeasurementId]=false;window.gtag("consent","update",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});return;}
    analyticsLoaded=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments)};
    window.gtag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    window.gtag("consent","update",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    window.gtag("js",new Date());
    if(config.ga4MeasurementId)window.gtag("config",config.ga4MeasurementId,{allow_google_signals:false,allow_ad_personalization_signals:false,send_page_view:false,page_location:location.origin+location.pathname});
    if(config.ga4MeasurementId)window.gtag("event","page_view",{page_location:location.origin+location.pathname,page_title:document.title,traffic_channel:trafficChannel});
    if(config.googleAdsId)window.gtag("config",config.googleAdsId,{allow_ad_personalization_signals:false});
    const load=s=>{const t=document.createElement("script");t.async=true;t.src=s;document.head.appendChild(t);};
    if(config.ga4MeasurementId||config.googleAdsId)load("https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(config.ga4MeasurementId||config.googleAdsId));
    if(/^GTM-[A-Z0-9]+$/.test(config.googleTagManagerId||"")){window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});load("https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(config.googleTagManagerId));}
    if(/^\d+$/.test(config.metaPixelId||"")){window.fbq=function(){window.fbq.callMethod?window.fbq.callMethod.apply(window.fbq,arguments):window.fbq.queue.push(arguments)};window.fbq.queue=[];window.fbq.loaded=true;window.fbq.version="2.0";window._fbq=window.fbq;window.fbq("consent","grant");window.fbq("init",config.metaPixelId);window.fbq("track","PageView");load("https://connect.facebook.net/en_US/fbevents.js");}
    if(/^\d+$/.test(config.linkedInPartnerId||"")){window._linkedin_partner_id=config.linkedInPartnerId;window._linkedin_data_partner_ids=[config.linkedInPartnerId];window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[];load("https://snap.licdn.com/li.lms-analytics/insight.min.js");}
  }
  const consentBanner=$("#consent-banner");
  if(readStore("bis_measurement_consent_v3")==="yes")enableAnalytics();
  else if(!offline && hasAnalytics() && readStore("bis_measurement_consent_v3")===null)consentBanner.hidden=false;
  $("#consent-accept")?.addEventListener("click",()=>{writeStore("bis_measurement_consent_v3","yes");consentBanner.hidden=true;enableAnalytics()});
  $("#consent-reject")?.addEventListener("click",()=>{writeStore("bis_measurement_consent_v3","no");consentBanner.hidden=true;analyticsEnabled=false;if(window.fbq)window.fbq("consent","revoke");if(config.ga4MeasurementId)window["ga-disable-"+config.ga4MeasurementId]=true;if(window.gtag)window.gtag("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});if(analyticsLoaded)location.reload()});
  $("#privacy-preferences")?.addEventListener("click",()=>{consentBanner.hidden=false;$("#consent-accept")?.focus()});
  document.addEventListener("click",e=>{
    const a=e.target.closest("a[href]");if(!a)return;const href=a.getAttribute("href");
    if((href.startsWith("https://techandsupport.com")||href.startsWith("https://www.techandsupport.com")))track("corporate_referral",{page_path:location.pathname});
    else if(servicePages.has(new URL(href,location.href).pathname.split("/").pop().replace(/\.html$/i,"")))track("service_click",{page_path:location.pathname});
    else if(href.startsWith("https://wa.me/"))track("whatsapp_click",{page_path:location.pathname});
    else if(href.startsWith("tel:"))track("phone_click",{page_path:location.pathname});
    else if(href.startsWith("mailto:"))track("email_click",{page_path:location.pathname});
    else if(/^(?:\.\/|\/)?contact(?:\.html)?\?type=quotation/.test(href))track("request_quote_click",{page_path:location.pathname});
    else if(/^(?:\.\/|\/)?contact(?:\.html)?\?type=assessment/.test(href))track("assessment_click",{page_path:location.pathname});
  });
  function setStatus(form,msg,state="",mail=false){
    const el=$(".status",form);el.className="status "+state;el.textContent=msg;
    if(mail){el.append(" ");const a=document.createElement("a");a.href="mailto:info@techandsupport.com";a.textContent="Email our team instead.";el.appendChild(a)}
  }
  const fields={landingPage:"",utmSource:"utm_source",utmMedium:"utm_medium",utmCampaign:"utm_campaign",utmContent:"utm_content",utmTerm:"utm_term"};
  function populate(form){
    Object.entries(fields).forEach(([name,key])=>{const el=form.elements.namedItem(name);if(el)el.value=key?(campaign[key]||""):cleanPage});
    if(form.elements.requestId && !form.elements.requestId.value) form.elements.requestId.value=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
    const kind=query.get("type");if(form.elements.type.tagName==="SELECT" && [...form.elements.type.options].some(o=>o.value===kind))form.elements.type.value=kind;
    let svc=query.get("service");if(svc==="Microsoft 365"||svc==="Microsoft Office 365")svc="Email Services";if(svc && [...form.elements.service.options].some(o=>o.value===svc))form.elements.service.value=svc;
  }
  const mathOps=["add","sub","mul","div"],symbols={add:"+",sub:"−",mul:"×",div:"÷"};
  const mathValue=({op,a,b})=>op==="add"?a+b:op==="sub"?a-b:op==="mul"?a*b:op==="div"?a/b:NaN;
  const randomInt=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
  function localMath(previous){
    const choices=mathOps.filter(op=>op!==previous),op=choices[randomInt(0,choices.length-1)];
    let a=randomInt(1,9),b=randomInt(1,9);
    if(op==="sub")a+=b;if(op==="div"){b=randomInt(2,9);a*=b;}
    return {op,a,b,token:""};
  }

  // Load the public widget only after a visitor submits a form, not during SEO crawling or page loading.
  let turnstileScriptPromise;
  const securityFetch=async(url,options={},timeout=12000)=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
    try{return await fetch(url,{...options,signal:controller.signal,cache:"no-store",credentials:"same-origin",redirect:"error"})}finally{clearTimeout(timer)}
  };
  function loadTurnstile(){
    if(window.turnstile?.render)return Promise.resolve(window.turnstile);
    if(turnstileScriptPromise)return turnstileScriptPromise;
    turnstileScriptPromise=new Promise((resolve,reject)=>{
      const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;
      const timeout=setTimeout(()=>{script.remove();reject(Error("Security verification could not load. Please retry or email us."))},15000);
      script.onload=()=>{clearTimeout(timeout);if(window.turnstile?.render)resolve(window.turnstile);else reject(Error("Security verification is temporarily unavailable."))};
      script.onerror=()=>{clearTimeout(timeout);script.remove();reject(Error("Security verification could not load. Please retry or email us."))};
      document.head.append(script);
    }).catch(e=>{turnstileScriptPromise=null;throw e});
    return turnstileScriptPromise;
  }
  async function verifyVisitor(form){
    const configResponse=await securityFetch("/api/config",{headers:{Accept:"application/json"}});
    const conf=await configResponse.json();
    if(!configResponse.ok||conf.ready!==true||typeof conf.sitekey!=="string"||! /^[A-Za-z0-9_-]{10,128}$/.test(conf.sitekey))throw Error("Secure online enquiries are temporarily unavailable. Please email our team.");
    const widget=await loadTurnstile();
    let host=$(".turnstile-host",form);
    if(!host){host=document.createElement("div");host.className="turnstile-host";const row=$("button[type=submit]",form).parentElement;row.insertBefore(host,row.firstChild)}
    host.hidden=false;
    let id=null;
    try{
      const token=await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error("Security verification timed out. Please try again.")),120000);
        const finish=(fn,v)=>{clearTimeout(timer);fn(v)};
        try{
          id=widget.render(host,{sitekey:conf.sitekey,action:"enquiry",appearance:"interaction-only",size:"flexible",execution:"render",retry:"never",
            callback:t=>finish(resolve,t),
            "error-callback":()=>{finish(reject,Error("Security verification failed. Please try again."));return true},
            "expired-callback":()=>finish(reject,Error("Security verification expired. Please try again.")),
            "timeout-callback":()=>finish(reject,Error("Security verification timed out. Please try again."))});
        }catch{finish(reject,Error("Security verification could not start."))}
      });
      if(typeof token!=="string"||!token||token.length>2048)throw Error("Security verification failed.");
      return {token,cleanup:()=>{try{if(id!==null)widget.remove(id)}catch{}host.replaceChildren();host.hidden=true;}};
    }catch(e){try{if(id!==null)widget.remove(id)}catch{}host.replaceChildren();host.hidden=true;throw e}
  }
  $$( "[data-lead-form]" ).forEach(form=>{
    populate(form);
    const answer=form.elements.captcha,consent=form.elements.consent,submit=$("button[type=submit]",form),feedback=$(".math-status",form),prompt=$(".math-prompt",form),newQuestion=$(".math-refresh",form);
    const previousKey="bis_math_op_"+answer.id;
    let challengeData=null,loading=true,submitting=false;
    const validAnswer=()=>!loading&&challengeData&&/^\d{1,3}$/.test(answer.value.trim())&&Number(answer.value.trim())===mathValue(challengeData);
    const syncGate=()=>{
      const valid=Boolean(validAnswer());
      answer.disabled=loading||submitting;
      newQuestion.disabled=loading||submitting;
      consent.disabled=!valid||submitting;
      if(!valid)consent.checked=false;
      submit.disabled=submitting||!valid||!consent.checked;
      feedback.className="math-status"+(valid?" verified":answer.value.trim()&&!loading?" wrong":"");
      feedback.textContent=loading?"Preparing a new question…":valid?"Verified. You can now accept the privacy notice.":answer.value.trim()?"Incorrect answer. Please try again.":"Enter the answer to enable privacy consent.";
    };
    async function refreshChallenge(){
      if(submitting)return;
      let previous=challengeData?.op||"";
      try{previous=previous||sessionStorage.getItem(previousKey)||""}catch{}
      loading=true;challengeData=null;answer.value="";consent.checked=false;prompt.textContent="Loading question…";syncGate();
      const challenge=localMath(previous);
      challengeData=challenge;
      try{sessionStorage.setItem(previousKey,challenge.op)}catch{}
      prompt.textContent=challenge.a+" "+symbols[challenge.op]+" "+challenge.b+" = ?";
      loading=false;syncGate();
    }
    const originalLabel=Array.from(submit.childNodes,n=>n.cloneNode(true));
    const updateSubmitLabel=()=>{
      if(submitting)return;
      if(form.elements.type.value==="quotation")submit.textContent="Submit custom quotation request";
      else submit.replaceChildren(...originalLabel.map(n=>n.cloneNode(true)));
    };
    form.elements.type.addEventListener("change",updateSubmitLabel);
    updateSubmitLabel();
    answer.addEventListener("input",syncGate);
    consent.addEventListener("change",syncGate);
    newQuestion.addEventListener("click",()=>{refreshChallenge();});
    form.addEventListener("reset",()=>queueMicrotask(()=>{updateSubmitLabel();refreshChallenge()}));
    refreshChallenge();
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      if(submitting)return;
      if(!validAnswer()||!consent.checked){syncGate();setStatus(form,"Complete the maths verification and accept the privacy notice.","error");return;}
      if(!form.reportValidity())return;
      // Browser validation is UX only; the edge worker validates every submitted field and bot token.
      if(offline||location.protocol!=="https:"){setStatus(form,"Local preview: enquiries send on the hosted HTTPS website only. Nothing was sent.","error",true);return;}
      const input=Object.fromEntries(new FormData(form).entries());
      if(input._gotcha){setStatus(form,"Unable to submit this request. Please email us directly.","error",true);return;}
      const name=String(input.name||"").trim(),email=String(input.email||"").trim(),phone=String(input.phone||"").trim(),message=String(input.message||"").trim(),company=String(input.company||"").trim(),city=String(input.city||"").trim();
      if(name.length<2||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[+\d ()-]{7,25}$/.test(phone)||phone.replace(/\D/g,"").length<7||phone.replace(/\D/g,"").length>15||message.length<10||(input.type!=="chat"&&(!company||!city))){setStatus(form,"Please enter a valid name, email, phone number and requirement.","error");return;}
      const payload={name,company,email,phone,message,city,type:String(input.type||"contact"),service:String(input.service||"General enquiry"),users:String(input.users||""),consent:"yes",_gotcha:"",landingPage:cleanPage.slice(0,100)};
      for(const [field,key] of Object.entries(fields)){if(key&&typeof input[field]==="string")payload[field]=input[field].slice(0,150);}
      submitting=true;syncGate();submit.textContent="Verifying…";setStatus(form,"Completing secure verification…");
      let verification=null,reference="";
      try{
        verification=await verifyVisitor(form);
        payload.turnstileToken=verification.token;
        submit.textContent="Submitting…";setStatus(form,"Sending your request…");
        const res=await securityFetch("/api/enquiry",{method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify(payload)},35000);
        let result;try{result=await res.json()}catch{throw Error("The enquiry service did not confirm acceptance. Please contact us directly.")}
        reference=typeof result.reference==="string"&&/^BIS-[A-F0-9]{12}$/.test(result.reference)?result.reference:"";
        if(!res.ok||result.ok!==true||!reference){throw Error((typeof result.message==="string"?result.message.slice(0,250):"Your request could not be accepted.")+(reference?" Reference: "+reference:""))}
        setStatus(form,"Request submitted to Tech and Support. Reference: "+reference+". Our team will contact you using the details supplied.","ok");
        const kind=form.elements.type.value;
        track("generate_lead",{lead_type:kind,page_path:location.pathname});
        track("form_submit_success",{lead_type:kind,page_path:location.pathname});
        if(kind==="support")track("existing_customer_enquiry",{page_path:location.pathname});
        if(kind==="chat")track("chat_enquiry",{page_path:location.pathname});
        if(kind==="quotation")track("request_quote",{page_path:location.pathname});
        if(kind==="assessment")track("assessment_request",{page_path:location.pathname});
        form.reset();populate(form);
        if(form.elements.requestId)form.elements.requestId.value=globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
      }catch(err){setStatus(form,err.name==="AbortError"?"Request timed out; delivery is unconfirmed. Please email our team before retrying.":err.message||"Unable to submit the request. Please email us.","error",true)}
      finally{
        verification?.cleanup();submitting=false;updateSubmitLabel();syncGate();
      }
    });
  });
  // Guided website assistant: local rule-based answers, no model API or continuous live agent.
  const dialog=$("#chat-dialog"),chatBody=$("#chat-body"),compose=$("#chat-compose"),chatFormBox=$("#chat-form-container"),chatField=$("#chat-question"),chatForm=$("[data-lead-form]",chatFormBox);
  let lastQuestion="",lastPrefill="";
  const addBubble=(text,user=false)=>{const el=document.createElement("div");el.className="bubble"+(user?" user":"");el.textContent=text;chatBody.appendChild(el);chatBody.scrollTop=chatBody.scrollHeight;return el};
  function showChatForm(service="General enquiry",question=lastQuestion){
    chatBody.hidden=true;compose.hidden=true;chatFormBox.hidden=false;chatFormBox.style.overflowY="auto";
    if(service&&[...chatForm.elements.service.options].some(o=>o.value===service))chatForm.elements.service.value=service;
    // Keep the actual visitor question rather than overwriting it with the submit command.
    const message=chatForm.elements.message;
    if(question&&(!message.value||message.value===lastPrefill)){message.value=question;lastPrefill=question;}
    chatForm.elements.name.focus();
  }
  function offerEnquiry(bubble,question,service="General enquiry"){
    const button=document.createElement("button");button.type="button";button.className="chat-enquiry-action";button.textContent="Submit an Enquiry →";
    button.addEventListener("click",()=>showChatForm(service,question));
    bubble.appendChild(button);chatBody.scrollTop=chatBody.scrollHeight;
  }
  function ask(q){
    q=q.trim().slice(0,450);if(!q)return;
    const lower=q.toLowerCase();
    addBubble(q,true);
    const command=/^(?:please\s+)?(?:submit(?:\s+(?:an?|my))?\s+(?:enquiry|inquiry|request)|contact(?:\s+(?:me|us))?|request(?:\s+(?:a|an))?\s+(?:quote|quotation|callback)|send(?:\s+(?:an?|my))?\s+(?:enquiry|inquiry))\s*[.!?]?$/i.test(q);
    if(!command)lastQuestion=q;
    if(/\b(?:submit|quotation|quote|assessment|enquiry|inquiry|callback|call back|speak (?:with|to) an expert|contact me)\b/.test(lower)){
      addBubble("I can forward your requirement to Tech and Support. Please complete the enquiry form so our business IT team can contact you.");
      const context=command&&lastQuestion?lastQuestion.toLowerCase():lower;
      showChatForm(/\b(?:audit|compliance)\b/.test(context)?"IT Audit & Compliance":/\bamc\b/.test(context)?"IT AMC Services":/\b(?:microsoft|365|email|gmail|google workspace|zoho)\b/.test(context)?"Email Services":"General enquiry",command?lastQuestion:q);return;
    }
    let reply,service="General enquiry";
    if(/\b(?:it audit|audit and compliance|compliance|control gaps|risk assessment)\b/.test(lower)){service="IT Audit & Compliance";reply="Our IT audit and compliance readiness service can review infrastructure, access, technical security controls, backups and documentation. Findings and remediation priorities are based on an agreed scope. This is advisory support, not accredited certification; intrusive testing requires separate authorization.";}
    else if(/\b(?:amc|annual maintenance|maintenance contract|it maintenance)\b/.test(lower)){service="IT AMC Services";reply="An IT AMC defines recurring maintenance, helpdesk and agreed onsite coverage. Actual cost depends on users, devices, servers, sites and support hours. Explore the IT AMC page, then request a written quotation.";}
    else if(/\b(?:existing customer|current customer|ticket|existing contract)\b/.test(lower)){reply="Existing customers should use the support channel specified in their contract. If you are unsure, call +91 97722 22016 or submit an enquiry for routing to our team.";}
    else if(/\b(?:onsite support|on-site support|your location|your office|service area|service coverage|support in jodhpur|support across india|where are you based|where are you located|coverage)\b/.test(lower)){reply="Tech and Support is based in Jodhpur. Local onsite visits and remote services across Rajasthan and India are arranged according to scope. We do not claim a separate local office in every city.";}
    else if(/\b(?:microsoft 365|m365|office 365|business email|email services|email support|exchange online|gmail|google workspace|zoho mail|amazon ses|aws email|mailbox)\b/.test(lower)){service="Email Services";reply="We can assess business email services across Microsoft 365 (Exchange Online), Google Workspace (Gmail), Zoho Mail and AWS email solutions such as Amazon SES for transactional email. We review domains, mailboxes, migration, licensing, SPF, DKIM, DMARC and security before agreeing scope.";}
    else if(/\b(?:firewall|wi-fi|wifi|network|networking|vpn|vlan|sd-wan|lan|wan)\b/.test(lower)){service="Network & Firewall";reply="We assist with LAN, WAN, Wi-Fi, VLANs, firewall policy and VPN arrangements. Site surveys, hardware and subscriptions are scoped separately.";}
    else if(/\b(?:cybersecurity|cyber security|ransomware|malware|hacked|phishing|endpoint security|network security)\b/.test(lower)){service="Cybersecurity";reply="Our scoped cybersecurity services include identity, endpoint and firewall reviews, vulnerability management and recovery readiness. Security testing requires written authorization.";}
    else if(/\b(?:backup|recovery|data loss|disaster recovery)\b/.test(lower)){service="Backup & Recovery";reply="We can review business-critical data, backup retention, separate copies, monitoring and restore tests. Recovery targets depend on the agreed scope.";}
    else if(/\b(?:cloud|azure|aws|on-premises|on premise)\b/.test(lower)){service="Cloud & Hybrid IT";reply="We support cloud readiness, Azure/AWS design, migration planning and managed operations, subject to authorized access and verified service scope.";}
    else if(/\b(?:it support|helpdesk|server|managed it|it infrastructure|computer support|infrastructure services)\b/.test(lower)){service="Managed IT & Helpdesk";reply="We provide business IT helpdesk, server and endpoint management, preventive maintenance, and infrastructure projects. Tell us how many users and locations need support.";}
    else if(/\b(?:website|web development|web design|digital marketing)\b/.test(lower)){service="Web & Digital";reply="We offer scoped business websites and digital services. We assess your business requirements before recommending an implementation.";}
    else if(/\b(?:automation|ai assistant|ai support|ai automation|artificial intelligence|ai)\b/.test(lower)){service="AI & Automation";reply="We offer scoped workflow automation, AI-assisted support and integration. We assess the requirements before recommending an implementation.";}
    if(reply){offerEnquiry(addBubble(reply+" If you need more specific help, submit your enquiry to our team."),q,service);track("assistant_query",{topic:"guided_answer"});}
    else{
      offerEnquiry(addBubble("I do not have a verified answer to that question. If you would like our team to review your request, click Submit an Enquiry below. Your question will be carried into the form; please add your name, email address and contact number."),q,"General enquiry");
      track("assistant_query",{topic:"human_followup"});
    }
  }
    let chatTrigger=null;
  function openChat(event){chatTrigger=event.currentTarget;closeNav();if(!dialog.open)dialog.showModal();(chatFormBox.hidden?chatField:chatForm.elements.name).focus();track("chat_open",{page_path:location.pathname});}
  $("#chat-launch")?.addEventListener("click",openChat);
  $$("[data-open-chat]").forEach(button=>button.addEventListener("click",openChat));
  $("#chat-close")?.addEventListener("click",()=>dialog.close());
  $("#chat-back")?.addEventListener("click",()=>{chatFormBox.hidden=true;chatBody.hidden=false;compose.hidden=false;chatField.focus()});
  $$(".chat-quick button").forEach(b=>b.addEventListener("click",()=>ask(b.dataset.question)));
  compose?.addEventListener("submit",e=>{e.preventDefault();ask(chatField.value);chatField.value=""});
  dialog?.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
  dialog?.addEventListener("close",()=>{if(chatTrigger?.offsetParent!==null)chatTrigger?.focus();else $("#chat-launch").focus();});
  // Selected owner-supplied excerpts appear in static HTML. The carousel moves one card at a time.
  const reviewsSection=$("#customer-reviews");
  if(reviewsSection){
    const link=$("#google-reviews-link"),status=$("#reviews-status"),summary=$("#review-summary"),carousel=$("#reviews-carousel"),trackEl=$("#reviews-track"),prev=$("#reviews-prev"),next=$("#reviews-next"),position=$("#reviews-position"),controls=$("#reviews-controls"),pause=$("#reviews-pause");
    const selected=Array.from(trackEl.querySelectorAll(".review-card-selected"),card=>({card:card.cloneNode(true)}));
    let items=selected.slice(),pageToken="",index=0,physical=0,loading=false,started=false,liveMode=false,busy=false,visible=false,hover=false,focus=false,touching=false;
    let totalCount=null,averageRating=null,settleTimer=0,lead=0;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let paused=reduced.matches;
    const selectedStatus="Selected customer testimonials, excerpted for length.";
    const desktopReviews=window.matchMedia("(min-width: 920px)"),tabletReviews=window.matchMedia("(min-width: 651px)");
    const visibleCount=()=>desktopReviews.matches?3:tabletReviews.matches?2:1;
    const safeGoogleLink=value=>{
      try{const u=new URL(value);if(u.protocol==="https:"&&!u.username&&!u.password&&(["share.google","maps.app.goo.gl","g.page"].includes(u.hostname)||(["www.google.com","maps.google.com","google.com"].includes(u.hostname)&&u.pathname.startsWith("/maps"))))link.href=u.href;}catch{}
    };
    safeGoogleLink(config.googleBusinessProfileUrl);
    function makeCard(item){
      if(item.card)return item.card.cloneNode(true);
      const card=document.createElement("article");card.className="review-card";
      const author=document.createElement("h3");author.className="review-author";author.textContent=item.author||"Google reviewer";
      const rating=document.createElement("p");rating.className="review-stars";
      const stars=document.createElement("span");stars.setAttribute("aria-hidden","true");stars.textContent="★".repeat(item.rating)+"☆".repeat(5-item.rating);
      const numeric=document.createElement("span");numeric.className="review-numeric";numeric.textContent=item.rating+" / 5";rating.append(stars,numeric);
      const date=document.createElement("p");date.className="review-date";
      if(item.date&&!Number.isNaN(Date.parse(item.date)))date.textContent=new Date(item.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
      const text=document.createElement("p");text.className="review-text";text.textContent=item.text||"Rating only — no written review.";
      card.append(author,rating,date,text);return card;
    }
    function pauseLabel(){
      pause.textContent=paused?"Play":"Pause";
      pause.setAttribute("aria-label",paused?"Play automatic testimonials":"Pause automatic testimonials");
      position.setAttribute("aria-live",paused?"polite":"off");
    }
    function updatePosition(){
      const size=visibleCount();
      const children=Array.from(trackEl.children);
      children.forEach((c,k)=>c.setAttribute("aria-hidden",String(k<physical||k>=physical+size)));
      position.textContent=(index+1)+" of "+(liveMode&&totalCount!==null?totalCount:items.length);
      const rotating=items.length>size||!!pageToken;
      controls.hidden=!rotating;
      prev.disabled=!rotating;next.disabled=!rotating;
      pauseLabel();
    }
    function setOffset(animate=false){
      trackEl.style.transition=animate&&!reduced.matches?"transform 420ms ease":"none";
      // Track width equals the viewport. Each card + gap is (viewport + 16px) / visible count.
      // Percentage transforms let CSS resolve the distance without synchronous geometry reads.
      const size=visibleCount(),step=physical/size;
      trackEl.style.transform=lead?"translate3d(calc("+(-step*100)+"% - "+(step*16)+"px),0,0)":"none";
    }
    function rebuild(){
      clearTimeout(settleTimer);busy=false;
      index=Math.max(0,Math.min(index,Math.max(0,items.length-1)));
      if(items.length<=visibleCount()&&!pageToken)index=0;
      const loop=items.length>visibleCount();
      lead=loop?visibleCount():0;
      // Clones on both ends make wraparound a normal transition, with no forced reflow.
      const cards=loop?[...items.slice(-lead),...items,...items.slice(0,lead)]:items;
      trackEl.replaceChildren(...cards.map(makeCard));
      trackEl.classList.toggle("is-sliding",loop);
      trackEl.parentElement.classList.add("reviews-enhanced");
      physical=lead+index;setOffset(false);updatePosition();
      summary.hidden=true;
      if(liveMode&&averageRating!==null&&totalCount!==null){summary.textContent=averageRating+" / 5  ·  "+totalCount+" Google reviews";summary.hidden=false;}
      else if(liveMode&&totalCount!==null){summary.textContent=totalCount+" Google reviews";summary.hidden=false;}
    }
    function finish(){
      clearTimeout(settleTimer);busy=false;
      if(physical!==lead+index){physical=lead+index;setOffset(false);}
      updatePosition();
    }
    async function loadReviews(token=""){
      if(loading)return false;
      loading=true;
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
      try{
        const response=await fetch("/api/reviews"+(token?"?pageToken="+encodeURIComponent(token):""),{headers:{Accept:"application/json"},cache:"no-store",signal:controller.signal});
        const data=await response.json();if(data.profileUrl)safeGoogleLink(data.profileUrl);
        if(!response.ok||!data.ready){status.textContent=liveMode?"More live reviews are temporarily unavailable.":selectedStatus;return false;}
        const incoming=(Array.isArray(data.items)?data.items:[]).filter(x=>x&&Number.isInteger(x.rating)&&x.rating>=1&&x.rating<=5&&typeof x.text==="string").map(x=>({author:typeof x.author==="string"?x.author:"",rating:x.rating,text:x.text,date:typeof x.date==="string"?x.date:""}));
        if(!liveMode){
          if(!incoming.length){status.textContent=selectedStatus;return false;}
          liveMode=true;items=[];index=0;
        }
        items.push(...incoming);
        pageToken=typeof data.nextPageToken==="string"&&data.nextPageToken!==token?data.nextPageToken:"";
        totalCount=Number.isInteger(data.totalReviewCount)?data.totalReviewCount:totalCount;
        averageRating=typeof data.averageRating==="number"?data.averageRating:averageRating;
        status.textContent="Live reviews from Google · Highest rating first.";
        rebuild();return true;
      }catch{status.textContent=liveMode?"More live reviews are temporarily unavailable.":selectedStatus;return false;}
      finally{clearTimeout(timer);loading=false;}
    }
    async function go(direction){
      if(busy||(loading&&liveMode))return;
      if(direction>0&&liveMode&&pageToken&&index+visibleCount()>=items.length){
        await loadReviews(pageToken);
      }
      if(items.length<=visibleCount())return;
      const length=items.length;
      busy=true;
      index=(index+direction+length)%length;
      physical=physical+direction;
      setOffset(true);updatePosition();
      settleTimer=setTimeout(finish,reduced.matches?0:460);
    }
    rebuild();
    const start=()=>{if(started)return;started=true;if(!offline)loadReviews();};
    if("IntersectionObserver" in window){const observer=new IntersectionObserver(entries=>{visible=entries.some(x=>x.isIntersecting);if(visible)start();},{threshold:.05});observer.observe(reviewsSection);}else{visible=true;start();}
    const ticker=setInterval(()=>{if(visible&&!paused&&!hover&&!focus&&!touching&&!document.hidden)go(1);},5500);
    pause.addEventListener("click",()=>{paused=!paused;pauseLabel();});
    reviewsSection.addEventListener("mouseenter",()=>{hover=true;});
    reviewsSection.addEventListener("mouseleave",()=>{hover=false;});
    reviewsSection.addEventListener("focusin",()=>{focus=true;});
    reviewsSection.addEventListener("focusout",e=>{if(!reviewsSection.contains(e.relatedTarget))focus=false;});
    reduced.addEventListener?.("change",e=>{if(e.matches){paused=true;pauseLabel();}});
    prev.addEventListener("click",()=>go(-1));next.addEventListener("click",()=>go(1));
    trackEl.addEventListener("keydown",e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();go(e.key==="ArrowRight"?1:-1);}});
    let swipeStart=null;
    trackEl.addEventListener("touchstart",e=>{touching=true;swipeStart=e.touches[0]?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
    trackEl.addEventListener("touchend",e=>{touching=false;if(!swipeStart||!e.changedTouches[0])return;const dx=e.changedTouches[0].clientX-swipeStart.x,dy=e.changedTouches[0].clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)go(dx<0?1:-1);},{passive:true});
    trackEl.addEventListener("touchcancel",()=>{touching=false;swipeStart=null;},{passive:true});
    // Rebuild only when the number of visible cards changes, not on every pixel resize.
    let reviewBreakpoint=visibleCount();
    const onReviewBreakpoint=()=>{const size=visibleCount();if(size!==reviewBreakpoint){reviewBreakpoint=size;rebuild();}};
    desktopReviews.addEventListener("change",onReviewBreakpoint);
    tabletReviews.addEventListener("change",onReviewBreakpoint);
  }
  const calculator=$("#amc-scope");
  if(calculator){
    $$("input[type=range][data-range-for]",calculator).forEach(slider=>{
      const exact=document.getElementById(slider.dataset.rangeFor);
      const syncSlider=()=>{const v=Number(exact.value);if(exact.value!==""&&Number.isFinite(v))slider.value=String(Math.min(Number(slider.max),Math.max(Number(slider.min),v)));};
      slider.addEventListener("input",()=>{exact.value=slider.value;});
      exact.addEventListener("input",syncSlider);
      syncSlider();
    });
    // Each checkbox group is intentionally single-choice: prevent contradictory coverage selections.
    $$("[data-choice-group]",calculator).forEach(group=>{
      const choices=$$('input[type="checkbox"]',group);
      choices.forEach(choice=>choice.addEventListener("change",()=>{
        if(choice.checked)choices.forEach(other=>{if(other!==choice)other.checked=false;});
        else if(!choices.some(other=>other.checked))choice.checked=true;
      }));
    });
    calculator.addEventListener("submit",e=>{
      e.preventDefault();if(!calculator.reportValidity())return;
      const fd=new FormData(calculator),d=Object.fromEntries(fd),num=k=>Number(fd.get(k))||0;
      const multi=k=>fd.getAll(k).filter(Boolean),fmt=k=>multi(k).join(", ")||"Not selected";
      const networkTotal=["switches","routers","firewalls","aps","network"].reduce((n,key)=>n+num(key),0);
      const compute=num("servers")+num("vm")+num("cloudvms"),endpoints=num("devices")+num("mobile");
      const tier=endpoints>100||num("users")>100||compute>12||num("sites")>3||networkTotal>35?"Enterprise IT Management":endpoints>25||num("users")>25||compute>2||num("sites")>1||d.security!=="Baseline"?"Business Managed IT":"Essential IT Support";
      const scope=[
        endpoints||num("users")?"User helpdesk, endpoint inventory and preventive maintenance":null,
        compute||num("storage")?"Server, virtualization, storage and cloud estate assessment":null,
        networkTotal||num("links")?"LAN/WAN, Wi-Fi, firewall and connectivity operations":null,
        num("printers")||num("cctv")?"Shared peripheral and CCTV/connectivity coordination as agreed":null,
        num("m365")||multi("emailProvider").length?"Business email administration, migration and security":null,
        num("backupworkloads")?"Backup workload inventory, monitoring and restoration planning":null,
        num("apps")?"Business application ownership and support dependency review":null,
        multi("needs").length?"Requested services: "+fmt("needs"):null,
        "Environment: "+d.environment+" | Delivery: "+d.delivery,
        "Cybersecurity: "+d.security+" | Backup: "+d.backup+" | Coverage: "+d.hours
      ].filter(Boolean);
      const details=[
        "IT AMC / end-to-end IT quotation request",
        "Indicative service model: "+tier,
        "Users: "+num("users")+" | Desktops/laptops: "+num("devices")+" | Mobile/tablets: "+num("mobile")+" | Printers/peripherals: "+num("printers"),
        "Physical servers: "+num("servers")+" | On-prem VMs: "+num("vm")+" | Storage appliances: "+num("storage")+" | Cloud instances: "+num("cloudvms"),
        "Office locations: "+num("sites")+" | Switches: "+num("switches")+" | Routers/WAN: "+num("routers")+" | Firewalls: "+num("firewalls")+" | Access points: "+num("aps")+" | Other network devices: "+num("network")+" | CCTV/IP cameras: "+num("cctv")+" | Internet/leased lines: "+num("links"),
        "Business email service users: "+num("m365")+" | Backup workloads: "+num("backupworkloads")+" | Business applications: "+num("apps"),
        "Environment: "+d.environment,
        "Infrastructure platforms: "+fmt("platform"),
        "Email platforms: "+fmt("emailProvider"),
        "Required IT services: "+fmt("needs"),
        "Support preference: "+d.delivery+" | Cybersecurity: "+d.security+" | Backup: "+d.backup+" | Coverage: "+d.hours,
        "Please assess these requirements and provide a tailored written quotation."
      ].join("\n");
      const box=$("#scope-result");box.hidden=false;box.replaceChildren();
      const h=document.createElement("h3");h.textContent="Suggested starting model: "+tier;box.append(h);
      const ul=document.createElement("ul");scope.forEach(x=>{const li=document.createElement("li");li.textContent=x;ul.append(li)});box.append(ul);
      const note=document.createElement("p");note.className="amc-disclaimer";note.textContent="Indicative scope for reference only. Actual scope, inclusions, fees and service levels are subject to the written agreement between the customer and Tech and Support.";box.append(note);
      const a=document.createElement("a");a.className="btn primary";
      // Fragment copies non-personal calculator results to Contact without sending them in request URLs.
      a.href=(offline?"contact.html":"/contact")+"?type=quotation&service="+encodeURIComponent("IT AMC Services")+"#scope="+encodeURIComponent(details);
      a.textContent="Request custom quotation";box.append(a);
      track("amc_calculator_complete",{page_path:location.pathname});
    });
  }
  if(pageName==="contact"&&query.get("service")==="IT AMC Services"&&query.get("type")==="quotation"){
    const fragment=new URLSearchParams(location.hash.slice(1));
    const details=fragment.get("scope")||query.get("scope");
    const f=$("main [data-lead-form]");
    if(details&&f&&!f.elements.message.value)f.elements.message.value=details.slice(0,2500);
    if(details&&f){
      const banner=document.createElement("p");banner.className="notice";banner.textContent="Your calculator requirements are prefilled. Enter your company, email, contact number and other required details, then send your quotation request to Tech and Support.";
      f.prepend(banner);
    }
  }
  const readiness=$$(".readiness-check");
  readiness.forEach(c=>c.addEventListener("change",()=>{$("#checklist-progress").textContent=readiness.filter(item=>item.checked).length+" of "+readiness.length+" items reviewed."; }));
  $("#print-checklist")?.addEventListener("click",async()=>{
    $("#readiness-print")?.remove();
    const print=document.createElement("section");print.id="readiness-print";
    const table=document.createElement("table"),head=document.createElement("thead"),brandRow=document.createElement("tr"),brandCell=document.createElement("th");
    table.className="print-checklist-table";
    const itemColumns=document.createElement("colgroup"),itemColumn=document.createElement("col");
    itemColumn.className="print-item-col";itemColumns.append(itemColumn);
    const statusColumns=document.createElement("colgroup");
    for(let k=0;k<2;k++){const col=document.createElement("col");col.className="print-status-col";statusColumns.append(col);}
    table.append(itemColumns,statusColumns);
    brandCell.colSpan=3;brandCell.className="print-brand-cell";
    const brand=document.createElement("div");brand.className="print-brand";
    const logo=document.createElement("img");logo.src="images/tech-and-support-logo.webp";logo.alt="Tech and Support official logo";logo.width=64;logo.height=64;
    const title=document.createElement("div"),h=document.createElement("h1");h.textContent="IT Readiness and Security Checklist";
    const website=document.createElement("p");website.textContent="www.bestitservices.in | www.techandsupport.com | info@techandsupport.com";
    const contact=document.createElement("p");contact.textContent="Tech and Support · Jodhpur, Rajasthan, India · WhatsApp / Call: +91 97722 22016";
    title.append(h,website,contact);brand.append(logo,title);brandCell.append(brand);
    const summary=document.createElement("p");summary.className="print-summary";
    const companyInput=$("#checklist-company")?.value.trim();
    summary.textContent=(companyInput?"Company / location: "+companyInput+"  |  ":"")+"Reviewed online: "+readiness.filter(c=>c.checked).length+" of "+readiness.length+"  |  "+new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+"  |  Tick one box per item. Planning checklist, not certification";
    brandCell.append(summary);brandRow.append(brandCell);head.append(brandRow);
    const headRow=document.createElement("tr"),itemHead=document.createElement("th"),statusHead=document.createElement("th");
    itemHead.scope="col";itemHead.rowSpan=2;itemHead.textContent="Checklist item";
    statusHead.scope="colgroup";statusHead.colSpan=2;statusHead.className="print-status-heading";statusHead.textContent="Status";
    headRow.append(itemHead,statusHead);head.append(headRow);
    const statusRow=document.createElement("tr");
    ["Reviewed","Not Reviewed"].forEach(text=>{
      const th=document.createElement("th");th.scope="col";th.className="print-status-heading";th.textContent=text;statusRow.append(th);
    });
    head.append(statusRow);table.append(head);
    let i=0;
    $$(".checklist-group").forEach(group=>{
      const tbody=document.createElement("tbody");
      const gr=document.createElement("tr");gr.className="print-group";const cell=document.createElement("td");cell.colSpan=3;cell.textContent=$("legend",group).textContent;gr.append(cell);tbody.append(gr);
      $$(".readiness-check",group).forEach(item=>{
        const row=document.createElement("tr"),desc=document.createElement("td");
        row.className="print-checklist-item";
        desc.textContent=(++i)+". "+item.closest("label").textContent.trim();
        const statusCell=(label,checked)=>{
          const cell=document.createElement("td"),box=document.createElement("span");
          cell.className="print-status-cell";box.className="print-status-box"+(checked?" is-reviewed":"");
          box.setAttribute("role","img");box.setAttribute("aria-label",label+(checked?" — marked":" — blank"));
          if(checked)box.textContent="✓";
          cell.append(box);return cell;
        };
        row.append(desc,statusCell("Reviewed",item.checked),statusCell("Not Reviewed",false));tbody.append(row);
      });
      table.append(tbody);
    });
    const foot=document.createElement("tfoot"),footRow=document.createElement("tr"),footCell=document.createElement("td");footCell.colSpan=3;footCell.className="print-footer-cell";
    const footTitle=document.createElement("strong");footTitle.textContent="Our IT Services & Solutions:";
    const footServices=document.createElement("p");footServices.className="print-service-list";
    footServices.append(footTitle,document.createTextNode(" Managed IT & AMC · Cloud & Infrastructure · Network Security · Cybersecurity · AI Automation · IT Audit"));
    footCell.append(footServices);footRow.append(footCell);foot.append(footRow);table.append(foot);
    print.append(table);document.body.append(print);document.body.classList.add("checklist-print");
    const cleanup=()=>{document.body.classList.remove("checklist-print");print.remove();};
    window.addEventListener("afterprint",cleanup,{once:true});
    try{await logo.decode();}catch{}
    try{window.print();}catch{cleanup();}
  });
})();
