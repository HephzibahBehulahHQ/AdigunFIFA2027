import { handlePrivateData } from "./private-data.mjs";
const cookieName = "__Host-adigunfifa2027-account";
const guestCookieName = "__Host-adigunfifa2027-trial";
const sessionCookieName = "__Host-adigunfifa2027-session";
const sessionAge = 8 * 60 * 60;
const guestDuration = 240_000;
const guestCookieAge = 365 * 24 * 60 * 60;
const challengeTime = 10 * 60_000;
const textEncoder = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!["/api/account", "/api/account/projects", "/api/account/profile", "/api/account/avatar"].includes(url.pathname))
      return reply(404, { error: "not-found" });
    const origin = request.headers.get("Origin");
    if (origin !== url.origin) return reply(403, { error: "origin-required" });
    if (request.method !== "POST")
      return reply(405, { error: "method-not-allowed" });
    return handleRequest(request, env, origin, url.pathname);
  },
};

async function handleRequest(request, env, origin, path) {
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    typeof env.ACCOUNT_SECRET!=='string'||env.ACCOUNT_SECRET.length<32 ||
    typeof env.ACCOUNT_RPC_PROOF!=='string'||env.ACCOUNT_RPC_PROOF.length!==72 ||
    !env.ACCOUNT_LIMITER
  ) {
    return reply(503, { error: "account-unavailable" });
  }
  try {
    if(new URL(env.SUPABASE_URL).protocol!=='https:')return reply(503,{error:'account-unavailable'});
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (path !== "/api/account") {
      if (env.PRIVATE_DATA_ENABLED !== "true") return reply(503, { error: "private-data-unavailable" });
      if (!request.headers.get("Content-Type")?.startsWith("application/json")) return reply(415, { error: "json-required" });
      if (!(await env.ACCOUNT_LIMITER.limit({ key: "private:" + ip })).success) return reply(429, { error: "wait-and-retry" });
      const session = await checkedSession(request, env, false);
      if (!session) return reply(401, { error: "verified-session-required" });
      if (request.headers.get("X-Account-Epoch") !== session.identityEpoch) return reply(409, { error: "account-changed" });
      const raw = await limitedBody(request, path.endsWith("/projects") ? 1100000 : 400000);
      if (raw === null) return reply(413, { error: "request-too-large" });
      let body; try { body = JSON.parse(raw); } catch { return reply(400, { error: "invalid-request" }); }
      return handlePrivateData(path.split("/").at(-1), body, session, env);
    }
    if (!request.headers.get("Content-Type")?.startsWith("application/json"))
      return reply(415, { error: "json-required" });
    const raw=await limitedBody(request);if(raw===null)return reply(413,{error:'request-too-large'});let body;try{body=JSON.parse(raw)}catch{return reply(400,{error:'invalid-request'})}
    const bucket = body?.step === "guest" ? "guest:" : "ip:";
    if (!(await env.ACCOUNT_LIMITER.limit({ key: bucket + ip })).success)
      return reply(429, { error: "wait-and-retry" });
    if (body?.step === "resume") {
      const challenge=await open(env,readCookie(request,cookieName));
      const pending=challenge?.expiresAt>Date.now()&&challenge.origin===origin&&typeof challenge.challengeID==='string'&&['register','sign-in','reset-password'].includes(challenge.mode)?{challengePending:true,mode:challenge.mode,challengeID:challenge.challengeID}:{};
      return reply(200,{step:"resume",...pending});
    }
    if (body?.step === "guest") return await guestTrial(body, request, env);
    if (body?.step === "cancel") return reply(200, { step: "cancelled" }, cookie("", 0));
    if (body?.step === "sign-out") {
      const rawSession=readCookie(request,sessionCookieName),saved=await open(env,rawSession);let revoked=!rawSession;
      if(saved?.userID&&saved?.accessToken){try{const result=await provider(env,'/rest/v1/rpc/'+(env.PRODUCT_ACCOUNT_PREFIX||'adigunfifa2027')+'_revoke_product_session',{},saved.accessToken,'public');revoked=result.ok&&await result.json()===true}catch{revoked=false}}
      return reply(200,{step:'signed-out',remoteRevocationConfirmed:revoked},[cookie('',0,sessionCookieName),cookie('',0),await rotateGuestContinuity(request,env)]);
    }
    if (body?.step === "begin") {
      return await begin(body, env, origin);
    }
    if (body?.step === "verify")
      return await verify(body, request, env, origin);
    return reply(400, { error: "invalid-request" });
  } catch {
    return reply(503, { error: "account-unavailable" });
  }
}

async function limitedBody(request,limit=4096){const declared=request.headers.get('Content-Length');if(declared&&(!/^\d+$/.test(declared)||Number(declared)>limit))return null;if(!request.body)return'';const reader=request.body.getReader(),blocks=[];let total=0;try{for(;;){const{done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();return null}blocks.push(value)}}finally{reader.releaseLock()}const bytes=new Uint8Array(total);let offset=0;for(const block of blocks){bytes.set(block,offset);offset+=block.byteLength}return new TextDecoder().decode(bytes)}

function readCookie(request, name) {
  return request.headers
    .get("Cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(name + "="))
    ?.slice(name.length + 1);
}

async function guestTrial(body, request, env) {
  const session = await checkedSession(request,env);
  if(session)return reply(200,{step:'signed-in',userID:session.userID,identityEpoch:session.identityEpoch,email:session.email,remainingMs:session.expiresAt-Date.now()});
  const challenge=await open(env,readCookie(request,cookieName));const pending=challenge?.expiresAt>Date.now()&&challenge.origin===new URL(request.url).origin&&typeof challenge.challengeID==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(challenge.challengeID)&&['register','sign-in','reset-password'].includes(challenge.mode)?{challengePending:true,mode:challenge.mode,challengeID:challenge.challengeID}:{};
  const saved = readCookie(request, guestCookieName);
  const trial = saved ? await open(env, saved) : null;
  const now = Date.now();
  if (trial?.kind === "guest" && Number.isSafeInteger(trial.expiresAt)) {
    const restored = typeof trial.continuityID === "string" ? trial : {...trial,continuityID:crypto.randomUUID()};
    return reply(200, {...pending,step:"guest",expiresAt:restored.expiresAt,serverNow:now,continuityID:restored.continuityID,remainingMs:Math.max(0,restored.expiresAt-now),trialAvailable:false},restored===trial?undefined:cookie(await seal(env,restored),guestCookieAge,guestCookieName));
  }
  if (saved || body.allowStart !== true)
    return reply(200, {...pending, step: "guest", remainingMs: 0, trialAvailable: !saved });
  const trialValue={kind:"guest",expiresAt:now+guestDuration,continuityID:crypto.randomUUID()};
  return reply(200,{...pending,step:"guest",expiresAt:trialValue.expiresAt,serverNow:now,continuityID:trialValue.continuityID,remainingMs:guestDuration,trialAvailable:false},cookie(await seal(env,trialValue),guestCookieAge,guestCookieName));
}

// Rotates recovery only. The original signed absolute budget is never extended.
async function rotateGuestContinuity(request,env){
 const value=await open(env,readCookie(request,guestCookieName));
 if(value?.kind!=="guest"||!Number.isSafeInteger(value.expiresAt))return;
 return cookie(await seal(env,{...value,continuityID:crypto.randomUUID()}),guestCookieAge,guestCookieName);
}

async function begin(body, env, origin) {
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const { mode, password } = body;
  if (
    !["register", "sign-in", "reset-password"].includes(mode) ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 256
  ) {
    return reply(400, { error: "invalid-email-or-password" });
  }

  if (
    !(
      await env.ACCOUNT_LIMITER.limit({
        key: "email:" + (await mac(env, "limit", email)),
      })
    ).success
  ) {
    return reply(429, { error: "wait-and-retry" });
  }

  const passwordProof = await mac(
    env,
    "product-password",
    JSON.stringify([email, password]),
  );
  if (mode === "sign-in") {
    const accepted = await rpc(env, "adigunfifa2027_check_product_password", {
      email_address: email,
      password_proof: passwordProof,
    });
    if (!accepted) return reply(401, { error: "invalid-product-credentials" });
  }
  const otpPath = new URL("/auth/v1/otp", env.SUPABASE_URL);
  otpPath.searchParams.set("redirect_to", origin);
  const sent = await provider(env, otpPath.pathname + otpPath.search, {
    email,
    create_user: mode === "register",
  });
  if (sent.status === 429) return reply(429, { error: "wait-and-retry" },undefined,credibleRetryAfter(sent));
  if (!sent.ok) {
    const detail = await sent.json().catch(() => null);
    const code = detail?.error_code ?? detail?.code;
    if (
      mode !== "reset-password" ||
      !["otp_disabled", "user_not_found"].includes(code)
    ) {
      return reply(503, { error: "email-code-unavailable" });
    }
  }

  const challengeID=crypto.randomUUID();
  const challenge = await seal(env, {
    challengeID,
    mode,
    email,
    passwordProof,
    origin,
    expiresAt: Date.now() + challengeTime,
  });
  return reply(
    200,
    { step: "verify",challengeID },
    cookie(challenge, challengeTime / 1000),
  );
}

async function verify(body, request, env, origin) {
  const saved = readCookie(request, cookieName);
  const challenge = await open(env, saved);
  if (
    !challenge ||
    challenge.origin !== origin ||
    typeof body.challengeID!=='string'||body.challengeID!==challenge.challengeID ||
    challenge.expiresAt <= Date.now()
  )
    return reply(400, { error: "email-code-request-required" });
  if (typeof body.code !== "string" || !/^\d{6,10}$/.test(body.code))
    return reply(400, { error: "invalid-email-code" });
  const checked = await provider(env, "/auth/v1/verify", {
    email: challenge.email,
    token: body.code,
    type: "email",
  });
  if (checked.status === 429) return reply(429, { error: "wait-and-retry" },undefined,credibleRetryAfter(checked));
  if (checked.status >= 500)
    return reply(503, { error: "account-unavailable" });
  if (!checked.ok)
    return reply(401, { error: "invalid-or-expired-email-code" });
  const session = await checked.json();
  if (
    typeof session?.access_token!=='string'||session.access_token.length>3000||
    !session.refresh_token || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(session.user?.id||'') || !Number.isFinite(session.expires_in) || session.expires_in<1 ||
    !session.user?.email_confirmed_at ||
    session.user.is_anonymous ||
    session.user.email?.toLowerCase() !== challenge.email
  ) {
    return reply(503, { error: "account-unavailable" });
  }

  const registration = challenge.mode === "register";
  const recovery = challenge.mode === "reset-password";
  const operation = registration
    ? "adigunfifa2027_activate_product_account"
    : recovery
      ? "adigunfifa2027_reset_product_password"
      : "adigunfifa2027_verify_product_session";
  const accepted = await rpc(
    env,
    operation,
    {
      email_address: challenge.email,
      password_proof: challenge.passwordProof,
    },
    session.access_token,
  );
  const cleared = cookie("", 0);
  if (!accepted)
    return reply(
      registration ? 409 : 401,
      { error: "product-account-not-authorized" },
      cleared,
    );
  if (registration) return reply(200, { step: "registered" }, cleared);
  if (recovery) return reply(200, { step: "password-reset" }, cleared);
  const sessionValue = await seal(env, {
    kind: "session",
    userID:session.user.id,accessToken:session.access_token,identityEpoch:crypto.randomUUID(),
    expiresAt:Date.now()+Math.min(sessionAge,session.expires_in)*1000,
  });
  if(textEncoder.encode(cookie(sessionValue,sessionAge,sessionCookieName)).length>3800)return reply(503,{error:'account-unavailable'});
  const sealed=await open(env,sessionValue);
  return reply(200, { step:"signed-in",userID:sealed.userID,identityEpoch:sealed.identityEpoch,email:session.user.email,remainingMs:sealed.expiresAt-Date.now() }, [
    cleared,
    cookie(sessionValue, Math.min(sessionAge,session.expires_in), sessionCookieName),
    await rotateGuestContinuity(request,env),
  ]);
}

function provider(env, path, data, token, schema) {
  const headers = {
    apikey: env.SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = "Bearer " + token;
  if (schema) headers["Content-Profile"] = schema;
  return fetch(new URL(path, env.SUPABASE_URL), {
    method: "POST",
    headers,
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10_000),
  });
}

async function rpc(env, name, data, token) {
  const prefix = env.PRODUCT_ACCOUNT_PREFIX ?? "adigunfifa2027";
  if (!["adigunfifa2027", "adigunfifa2027_preview"].includes(prefix))
    throw new Error("Invalid account namespace");
  const response = await provider(
    env,
    "/rest/v1/rpc/" + name.replace(/^adigunfifa2027/, prefix),
    { ...data, worker_proof: env.ACCOUNT_RPC_PROOF },
    token,
    "public",
  );
  if (!response.ok) throw new Error("Account authorization unavailable");
  const allowed = await response.json();
  if (typeof allowed !== "boolean")
    throw new Error("Invalid account authorization result");
  return allowed;
}

function credibleRetryAfter(response){const value=response.headers.get('Retry-After');if(!value)return;if(/^\d{1,6}$/.test(value)&&Number(value)<=86400)return value;const date=Date.parse(value);if(!/^\d+$/.test(value)&&Number.isFinite(date)&&date>=Date.now()-60000&&date<=Date.now()+604800000)return value}

function reply(status, payload, setCookie,retryAfter) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "Cloudflare-CDN-Cache-Control":"no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if(retryAfter)headers.set('Retry-After',retryAfter);
  for (const value of [setCookie].flat().filter(Boolean))
    headers.append("Set-Cookie", value);
  return Response.json(payload, { status, headers });
}

function cookie(value, expires, name = cookieName) {
  return `${name}=${value}; Path=/; Max-Age=${expires}; Secure; HttpOnly; SameSite=Lax`;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function unhex(string) {
  return Uint8Array.from(string.match(/../g), (byte) => parseInt(byte, 16));
}

async function mac(env, purpose, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode("adigunfifa2027:" + purpose + ":" + env.ACCOUNT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, textEncoder.encode(value)));
}

async function sealKey(env) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    textEncoder.encode("adigunfifa2027:challenge:" + env.ACCOUNT_SECRET),
  );
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

const compact=value=>btoa(String.fromCharCode(...new Uint8Array(value))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const uncompact=value=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),char=>char.charCodeAt(0));
async function seal(env, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await sealKey(env),
    textEncoder.encode(JSON.stringify(data)),
  );
  if(data.kind==='session')return'v2.'+compact(iv)+'.'+compact(ciphertext);
  return hex(iv) + "." + hex(ciphertext);
}

async function open(env, value) {
  if(!value||value.length>3800)return null;
  const modern=/^v2\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{24,3750}$/.test(value);
  if(!modern&&!/^[0-9a-f]{24}\.(?:[0-9a-f]{2}){17,1024}$/.test(value))return null;
  try {
    const [iv,ciphertext]=modern?value.split('.').slice(1):value.split('.');
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: modern?uncompact(iv):unhex(iv) },
      await sealKey(env),
      modern?uncompact(ciphertext):unhex(ciphertext),
    );
    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    return null;
  }
}


// Public SPA files are not credentials. Cost-bearing/private operations use these
// encrypted HttpOnly cookies and their absolute server-side deadlines instead.
async function checkedSession(request,env,requireExpected=true){
 if(readCookie(request,"__Host-adigunfifa2027-local-signout")==="1")return null;
 const value=await open(env,readCookie(request,sessionCookieName));if(value?.kind!=='session'||!Number.isSafeInteger(value.expiresAt)||value.expiresAt<=Date.now()||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value.userID||'')||typeof value.accessToken!=='string'||!value.identityEpoch||(requireExpected&&request.headers.get('X-Account-Epoch')!==value.identityEpoch))return null;
 const response=await fetch(new URL('/auth/v1/user',env.SUPABASE_URL),{headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+value.accessToken},signal:AbortSignal.timeout(10000),cache:'no-store'});if([401,403].includes(response.status))return null;if(!response.ok)throw Error('Account verification unavailable');const user=await response.json();if(user.id!==value.userID||!user.email_confirmed_at||user.is_anonymous)return null;
 const prefix=env.PRODUCT_ACCOUNT_PREFIX||'adigunfifa2027';if(!['adigunfifa2027','adigunfifa2027_preview'].includes(prefix))return null;const verified=await provider(env,'/rest/v1/rpc/'+prefix+'_has_verified_product_session',{},value.accessToken,'public');if([401,403].includes(verified.status))return null;if(!verified.ok)throw Error('Account verification unavailable');if(await verified.json()!==true)return null;return{...value,email:user.email};
}
export async function activeProductAccess(request,env){
 if(!env.ACCOUNT_SECRET)return null;const session=await checkedSession(request,env);if(session)return{kind:'session',expiresAt:session.expiresAt,userID:session.userID,identityEpoch:session.identityEpoch};const trial=await open(env,readCookie(request,guestCookieName));return trial?.kind==='guest'&&Number.isSafeInteger(trial.expiresAt)&&trial.expiresAt>Date.now()?{kind:'guest',expiresAt:trial.expiresAt}:null;
}
