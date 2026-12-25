// La atribución del contacto es independiente de las estadísticas opcionales.
(() => {
  "use strict";
  const ID = "G-BCSW6CKQVB"; // ID público del flujo web. Solo se carga tras aceptar.
  const options = [
    ["source", "Canal", "linkedin email referido google meta whatsapp instagram facebook youtube tiktok"],
    ["medium", "Medio", "social paid_social email cpc organic"],
    ["campaign", "Campaña", "procesos cursos software agentes"],
    ["content", "Mensaje de campaña", "ahorro-tiempo pendientes-sin-responsable correo-excel abu-ia borrador-ia planilla-control"],
  ];
  const params = new URLSearchParams(location.search);
  const attribution = [];
  const campaign = {};
  const links = [...document.querySelectorAll("a[data-carry-campaign]")];
  for (const [key, label, values] of options) {
    const name = `utm_${key}`;
    const value = params.get(name);
    if (params.getAll(name).length !== 1 || !values.split(" ").includes(value)) continue;
    attribution.push(`${label}: ${value}`);
    campaign[key === "campaign" ? "campaign_name" : `campaign_${key}`] = value;
    for (const link of links) {
      const url = new URL(link.href);
      if (url.origin !== location.origin) continue;
      url.searchParams.set(name, value);
      link.href = url.href;
    }
  }
  // No confundir el sitio que enlazó con una búsqueda o una venta comprobada.
  const previous = new Map([
    ["/software-a-medida/", "Software"], ["/agentes-de-ia/", "Agentes"],
    ["/guias/automatizar-correos-y-planillas/", "Guía Excel"], ["/cursos/", "Cursos"],
    ["/estudios-juridicos/", "Jurídico"],
  ]);
  const sites = new Map([
    ["www.google.com", "Google"], ["www.google.cl", "Google"], ["www.bing.com", "Bing"],
    ["l.instagram.com", "Instagram"], ["www.instagram.com", "Instagram"],
    ["www.tiktok.com", "TikTok"], ["www.youtube.com", "YouTube"],
    ["www.facebook.com", "Facebook"], ["www.linkedin.com", "LinkedIn"],
  ]);
  let referrer = "";
  try {
    const from = document.referrer && new URL(document.referrer);
    if (from && from.origin === location.origin && from.pathname !== location.pathname && previous.has(from.pathname)) {
      attribution.push(`Desde: ${previous.get(from.pathname)}`);
    } else if (from && from.protocol === "https:" && sites.has(from.host) && !campaign.campaign_source) {
      referrer = from.origin + "/";
      attribution.push(`Referencia: ${sites.get(from.host)}`);
    }
  } catch { /* Sin referencia utilizable. */ }
  const allowed = new Set(["generate_lead", "whatsapp_click", "email_click"]);
  let active = false;
  function tag() { window.dataLayer.push(arguments); }
  function evento(name) {
    if (!active || !allowed.has(name)) return;
    try { tag("event", name, {send_to: ID}); } catch { /* El contacto tiene prioridad. */ }
  }
  window.MMJ = Object.freeze({origen: attribution.join("\n"), evento});
  const routes = ["/", "/cursos/", "/estudios-juridicos/", "/software-a-medida/",
    "/agentes-de-ia/", "/guias/automatizar-correos-y-planillas/"];
  if (!/^G-[A-Z0-9]{10}$/.test(ID) || location.origin !== "https://mmjsystems.cl" ||
      !routes.includes(location.pathname)) return;

  const key = "mmj.analytics.v1";
  const disable = `ga-disable-${ID}`;
  const box = document.createElement("aside");
  box.setAttribute("aria-label", "Preferencias de estadísticas");
  box.style.cssText = "background:#faf5e9;color:#211b16;padding:1rem;text-align:center;font:1rem/1.5 Helvetica,sans-serif";
  const text = document.createElement("p");
  text.style.cssText = "max-width:65ch;color:inherit;margin:0 auto .6rem;font:inherit";
  text.textContent = "¿Nos permites usar cookies de Google Analytics? Google recibirá datos de navegación para medir visitas y clics de contacto. Puedes rechazar y usar el sitio igual, o cambiar tu decisión al pie de la página.";
  function button(label, action) {
    const node = document.createElement("button");
    node.type = "button";
    node.style.cssText = "background:#fff;color:#211b16;border:1px solid currentColor;padding:.6rem;margin:.25rem;min-height:44px;cursor:pointer;font:inherit";
    node.textContent = label;
    node.onclick = action;
    return node;
  }
  function start() {
    if (active) return;
    active = true;
    window[disable] = false;
    if (window.dataLayer) return;
    window.dataLayer = [];
    tag("consent", "default", {analytics_storage:"granted", ad_storage:"denied",
      ad_user_data:"denied", ad_personalization:"denied"});
    // Aplicar las restricciones antes de inicializar la etiqueta, no solo al configurar el flujo.
    const settings = {...campaign, send_page_view:false, allow_google_signals:false,
      allow_ad_personalization_signals:false, page_referrer:referrer, page_location:location.origin + location.pathname};
    tag("set", settings);
    tag("js", new Date());
    tag("config", ID, settings);
    tag("event", "page_view", {send_to:ID});
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.append(script);
  }
  function choose(yes) {
    try { localStorage.setItem(key, yes ? "yes" : "no"); } catch { /* Solo esta página. */ }
    applyChoice(yes ? "yes" : "no");
  }
  function applyChoice(value) {
    if (value === "yes") start();
    else if (active) {
      active = false;
      window[disable] = true;
      for (const name of ["_ga", `_ga_${ID.slice(2)}`]) {
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=mmjsystems.cl; Secure`;
      }
    }
    box.hidden = value === "yes" || value === "no";
    edit.hidden = !box.hidden;
  }
  const accept = button("Aceptar", () => choose(true));
  const reject = button("Rechazar", () => choose(false));
  const edit = button("Preferencias de estadísticas", () => {
    edit.hidden = true;
    box.hidden = false;
    accept.focus();
  });
  box.append(text, accept, reject);
  // El pie de Cursos deja espacio para la barra fija en celulares.
  document.querySelector("footer").before(box, edit);
  function syncChoice() {
    let saved;
    try { saved = localStorage.getItem(key); } catch { /* Sin permiso persistido. */ }
    applyChoice(saved);
  }
  syncChoice();
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) syncChoice();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) syncChoice();
  });
  document.addEventListener("click", event => {
    const href = event.target.closest("a")?.href || "";
    if (href.startsWith("mailto:")) evento("email_click");
    if (href.startsWith("https://wa.me/")) evento("whatsapp_click");
  });
})();
