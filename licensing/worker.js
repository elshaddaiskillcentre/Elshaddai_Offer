const ALLOWED_ORIGIN = "https://elshaddaiskillcentre.github.io";
const PRODUCT = "12th Computer Applications – One Mark Centum";
const PRICE_INR = 199;

function headers(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function respond(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status,
    headers: Object.assign(headers(origin), {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    })
  });
}
function normEmail(v) { return String(v || "").trim().toLowerCase(); }
function validEmail(v) { return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function normCode(v) { return String(v || "").trim().toUpperCase().replace(/\s+/g, ""); }
async function sha256(v) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return Array.from(new Uint8Array(digest)).map(function(b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const hex = Array.from(bytes).map(function(b) { return b.toString(16).padStart(2, "0"); }).join("").toUpperCase();
  return "ELSH-" + hex.slice(0, 8) + "-" + hex.slice(8, 16) + "-" + hex.slice(16, 24);
}
function equalSecret(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
async function getBody(req) {
  const size = Number(req.headers.get("content-length") || "0");
  if (size > 4096) throw new Error("Request too large");
  return await req.json();
}
function adminOK(req, env) {
  return !!env.ADMIN_API_KEY && equalSecret(req.headers.get("Authorization") || "", "Bearer " + env.ADMIN_API_KEY);
}
async function studentEndpoint(req, env, mode) {
  const origin = req.headers.get("Origin") || "";
  let body;
  try { body = await getBody(req); } catch (e) { return respond({ok:false,error:"Invalid JSON request."},400,origin); }
  const email = normEmail(body.email);
  const code = normCode(body.license_code || body.code);
  if (!validEmail(email) || code.length < 10 || code.length > 64) return respond({ok:false,error:"Enter a valid email and licence code."},400,origin);

  const item = await env.DB.prepare("SELECT id,email,status,activated_at FROM licenses WHERE code_hash = ?")
    .bind(await sha256(code)).first();
  if (!item || item.email !== email) return respond({ok:false,error:"Invalid licence code or email address."},401,origin);
  if (item.status === "revoked") return respond({ok:false,error:"This licence has been revoked. Contact Elshaddai Skill Centre."},403,origin);
  if (mode === "verify" && item.status !== "active") return respond({ok:false,active:false,error:"Licence has not yet been activated."},403,origin);

  const now = new Date().toISOString();
  if (mode === "activate") {
    await env.DB.prepare("UPDATE licenses SET status='active', activated_at=COALESCE(activated_at, ?), last_verified_at=? WHERE id=? AND email=? AND status IN ('issued','active')")
      .bind(now,now,item.id,email).run();
    await env.DB.prepare("INSERT INTO activation_events(id,license_id,email,event_type,created_at) VALUES(?,?,?,'activated_or_reactivated',?)")
      .bind(crypto.randomUUID(),item.id,email,now).run();
  } else {
    await env.DB.prepare("UPDATE licenses SET last_verified_at=? WHERE id=? AND email=? AND status='active'")
      .bind(now,item.id,email).run();
  }
  return respond({ok:true,active:true,product:PRODUCT,access:"lifetime",email:email,activated_at:item.activated_at || now,message:mode === "activate" ? "Licence activated successfully." : "Licence is valid."},200,origin);
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    if (req.method === "OPTIONS") return new Response(null,{status:204,headers:headers(origin)});
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/,"") || "/";
    try {
      if (req.method === "GET" && path === "/health") {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return respond({ok:true,service:"Elshaddai Licence API",database:"connected"},200,origin);
      }
      if (req.method === "POST" && path === "/activate") return studentEndpoint(req,env,"activate");
      if (req.method === "POST" && path === "/verify") return studentEndpoint(req,env,"verify");

      if (path.indexOf("/admin/") === 0) {
        if (!adminOK(req,env)) return respond({ok:false,error:"Unauthorised."},401,origin);

        if (req.method === "POST" && path === "/admin/setup") {
          const statements = [
            `CREATE TABLE IF NOT EXISTS payments (
              id TEXT PRIMARY KEY,
              student_email TEXT NOT NULL,
              amount_inr INTEGER NOT NULL CHECK (amount_inr = 199),
              payment_reference TEXT NOT NULL UNIQUE,
              status TEXT NOT NULL CHECK (status IN ('verified','refunded','rejected')),
              verified_at TEXT NOT NULL
            )`,
            `CREATE TABLE IF NOT EXISTS licenses (
              id TEXT PRIMARY KEY,
              code_hash TEXT NOT NULL UNIQUE,
              email TEXT NOT NULL,
              amount_inr INTEGER NOT NULL CHECK (amount_inr = 199),
              payment_reference TEXT NOT NULL UNIQUE,
              status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','active','revoked')),
              created_at TEXT NOT NULL,
              activated_at TEXT,
              last_verified_at TEXT,
              revoked_at TEXT,
              FOREIGN KEY (payment_reference) REFERENCES payments(payment_reference)
            )`,
            "CREATE INDEX IF NOT EXISTS idx_licenses_email ON licenses(email)",
            "CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status)",
            `CREATE TABLE IF NOT EXISTS activation_events (
              id TEXT PRIMARY KEY,
              license_id TEXT NOT NULL,
              email TEXT NOT NULL,
              event_type TEXT NOT NULL,
              created_at TEXT NOT NULL,
              FOREIGN KEY (license_id) REFERENCES licenses(id)
            )`,
            "CREATE INDEX IF NOT EXISTS idx_activation_events_license ON activation_events(license_id)",
            `CREATE TABLE IF NOT EXISTS admin_logs (
              id TEXT PRIMARY KEY,
              action TEXT NOT NULL,
              license_id TEXT NOT NULL,
              email TEXT NOT NULL,
              created_at TEXT NOT NULL
            )`
          ];
          for (const sql of statements) {
            await env.DB.prepare(sql).run();
          }
          return respond({ok:true,message:"Required licence tables are ready. Existing records were not deleted.",tables:["payments","licenses","activation_events","admin_logs"]},200,origin);
        }

        if (req.method === "POST" && path === "/admin/licenses") {
          let body;
          try { body = await getBody(req); } catch (e) { return respond({ok:false,error:"Invalid JSON request."},400,origin); }
          const email = normEmail(body.email);
          const reference = String(body.payment_reference || "").trim();
          if (!validEmail(email)) return respond({ok:false,error:"Enter a valid student email."},400,origin);
          if (Number(body.amount_inr) !== PRICE_INR) return respond({ok:false,error:"The verified payment amount must be exactly ₹199."},400,origin);
          if (reference.length < 5 || reference.length > 120) return respond({ok:false,error:"Enter the verified UPI transaction reference."},400,origin);

          const code = newCode();
          const id = crypto.randomUUID();
          const now = new Date().toISOString();
          try {
            await env.DB.batch([
              env.DB.prepare("INSERT INTO payments(id,student_email,amount_inr,payment_reference,status,verified_at) VALUES(?,?,199,?,'verified',?)")
                .bind(crypto.randomUUID(),email,reference,now),
              env.DB.prepare("INSERT INTO licenses(id,code_hash,email,amount_inr,payment_reference,status,created_at) VALUES(?,?,?,199,?,'issued',?)")
                .bind(id,await sha256(normCode(code)),email,reference,now),
              env.DB.prepare("INSERT INTO admin_logs(id,action,license_id,email,created_at) VALUES(?,'license_issued',?,?,?)")
                .bind(crypto.randomUUID(),id,email,now)
            ]);
          } catch (e) {
            if (String(e.message || e).toLowerCase().indexOf("unique") >= 0) return respond({ok:false,error:"This UPI transaction reference has already been used."},409,origin);
            throw e;
          }
          return respond({ok:true,license_id:id,email:email,amount_inr:199,payment_reference:reference,license_code:code,status:"issued",note:"Copy this code now. It is shown only once."},201,origin);
        }

        if (req.method === "GET" && path === "/admin/licenses") {
          const email = normEmail(url.searchParams.get("email") || "");
          const query = email && validEmail(email)
            ? await env.DB.prepare("SELECT id,email,amount_inr,payment_reference,status,created_at,activated_at,last_verified_at FROM licenses WHERE email=? ORDER BY created_at DESC LIMIT 100").bind(email).all()
            : await env.DB.prepare("SELECT id,email,amount_inr,payment_reference,status,created_at,activated_at,last_verified_at FROM licenses ORDER BY created_at DESC LIMIT 100").all();
          return respond({ok:true,licenses:query.results || []},200,origin);
        }

        if (req.method === "POST" && path === "/admin/revoke") {
          let body;
          try { body = await getBody(req); } catch (e) { return respond({ok:false,error:"Invalid JSON request."},400,origin); }
          const id = String(body.license_id || "").trim();
          if (!id) return respond({ok:false,error:"license_id is required."},400,origin);
          const now = new Date().toISOString();
          const result = await env.DB.prepare("UPDATE licenses SET status='revoked',revoked_at=? WHERE id=? AND status!='revoked'").bind(now,id).run();
          if (!result.meta || !result.meta.changes) return respond({ok:false,error:"Licence not found or already revoked."},404,origin);
          await env.DB.prepare("INSERT INTO admin_logs(id,action,license_id,email,created_at) SELECT ?,'license_revoked',id,email,? FROM licenses WHERE id=?")
            .bind(crypto.randomUUID(),now,id).run();
          return respond({ok:true,message:"Licence revoked."},200,origin);
        }
      }
      return respond({ok:false,error:"Endpoint not found."},404,origin);
    } catch (e) {
      console.error("Elshaddai licence API error",e);
      return respond({ok:false,error:"Internal server error."},500,origin);
    }
  }
};