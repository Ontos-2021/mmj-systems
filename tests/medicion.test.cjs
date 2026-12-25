const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync(require.resolve('../medicion.js'), 'utf8');
function setup(origin='https://mmjsystems.cl', enabled=true, referrer='', query=null) {
  const links = ['/cursos/?curso=abu#seleccion', 'https://otro.example/'].map(url=>({href:new URL(url,origin).href}));
  const tags = [], saved = new Map(), buttons = [];
  const body = {append(...args){tags.push(...args)}};
  const footer = {before(...args){tags.push(...args,footer)}};
  const document = {body,head:body,querySelector(s){return s==='footer'?footer:null}, cookie:'',addEventListener(){},querySelectorAll(){return links},
    createElement(tag){const el={tag,style:{},setAttribute(){},append(){},remove(){}};
      if(tag==='button') buttons.push(el); return el;}};
  const location = new URL(origin+'/cursos/?utm_source=tiktok&utm_medium=social&utm_campaign=cursos&utm_content=abu-ia&email=privado&curso=abu#privado');
  document.referrer=referrer;
  if(query!==null) location.search=query;
  const listeners = {};
  const env = {document,location,URL,URLSearchParams, listeners,
    addEventListener(type, listener){listeners[type]=listener},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}};
  env.window=env;
  const fixture = code.replace(/const ID = "[^"]*";/, `const ID = "${enabled ? 'G-TEST123456' : ''}";`);
  vm.runInNewContext(enabled === 'published' ? code : fixture, env);
  return {env,links,tags,buttons,saved};
}

test('Campaña admitida, sin perder curso ni ancla, sin copiar datos ni cruzar origen',()=>{
  const {env,links,tags}=setup(undefined,false);
  assert.match(links[0].href,/curso=abu.*utm_source=tiktok.*#seleccion$/);
  assert.doesNotMatch(links[0].href,/privado/);
  assert.equal(links[1].href,'https://otro.example/');
  assert.match(env.MMJ.origen,/Canal: tiktok/);
  assert.equal(tags.length,0);
});
test('El flujo configurado solo carga una etiqueta tras aceptar y no habilita anuncios',()=>{
  const {env,tags,buttons}=setup(undefined,'published');
  assert.equal(env.dataLayer,undefined);
  assert.equal(tags.filter(t=>t.tag==='script').length,0);
  const accept=buttons.find(b=>b.textContent==='Aceptar');
  assert.ok(accept,'Falta la opción de consentimiento en el dominio publicado');
  accept.onclick();
  const scripts=tags.filter(t=>t.tag==='script');
  assert.equal(scripts.length,1);
  const id=new URL(scripts[0].src).searchParams.get('id');
  assert.match(id,/^G-[A-Z0-9]{10}$/);
  assert.equal(id,'G-BCSW6CKQVB');
  assert.deepEqual(Array.from(env.dataLayer,x=>x[0]), ['consent','set','js','config','event']);
  const settings=env.dataLayer[1][1];
  assert.deepEqual(settings,env.dataLayer[3][2]);
  assert.equal(settings.page_location,'https://mmjsystems.cl/cursos/');
  assert.doesNotMatch(JSON.stringify(settings),/privado|email=/);
  const config=env.dataLayer.find(x=>x[0]==='config');
  assert.equal(config[1],id);
  assert.equal(config[2].allow_google_signals,false);
  assert.equal(config[2].allow_ad_personalization_signals,false);
  assert.equal(config[2].send_page_view,false);
  const consent=env.dataLayer.find(x=>x[0]==='consent')[2];
  for(const k of ['ad_storage','ad_user_data','ad_personalization']) assert.equal(consent[k],'denied');
  assert.equal(env.dataLayer.filter(x=>x[1]==='page_view'&&x[2].send_to===id).length,1);
});
test('Sin ID, en local o sin aceptar no se carga GA4',()=>{
  for(const {env,tags,buttons} of [setup(undefined,false),setup('http://localhost'),setup('https://preview.example'),setup()]) {
    buttons.find(b=>b.textContent==='Rechazar')?.onclick();
    env.MMJ.evento('generate_lead');
    assert.ok(!tags.some(t=>t.tag==='script'));
    assert.equal(env.dataLayer,undefined);
  }
});
test('Con aceptación explícita solo registra eventos y metadatos permitidos. Retiro inmediato',()=>{
  const {env,tags,buttons}=setup();
  buttons.find(b=>b.textContent==='Aceptar').onclick();
  assert.equal(tags.filter(t=>t.tag==='script').length,1);
  env.MMJ.evento('privado');env.MMJ.evento('whatsapp_click','privado');
  const data=JSON.stringify(env.dataLayer);
  assert.match(data,/whatsapp_click/);assert.match(data,/page_view/);assert.match(data,/tiktok/);
  assert.doesNotMatch(data,/privado|email=|curso=abu/);
  buttons.find(b=>b.textContent==='Rechazar').onclick();
  const end=env.dataLayer.length;env.MMJ.evento('generate_lead');
  assert.equal(env.dataLayer.length,end);assert.equal(env['ga-disable-G-TEST123456'],true);
});

test('Referencia externa: solo dominio conocido sin ruta ni datos privados',()=>{
  for(const [url, expected] of [['https://www.google.cl/search?q=privado','https://www.google.cl/'],
    ['https://www.google.cl.example/privado',''],['https://privado.invalid',''],['','']]) {
    const {env,buttons}=setup(undefined,true,url,'?utm_source=tiktok&utm_source=meta&utm_medium=privado&utm_content=privado');
    buttons[0].onclick();
    const cfg=env.dataLayer.find(x=>x[0]==='config')[2];
    assert.equal(cfg.page_referrer,expected);
    assert.equal(env.MMJ.origen, expected ? 'Referencia: Google' : '');
    assert.doesNotMatch(JSON.stringify(env.dataLayer),/privado|tiktok|meta/);
  }
});

test('Al ir a contacto conserva el servicio anterior, nunca el texto de su URL',()=>{
  const {env}=setup(undefined,false,'https://mmjsystems.cl/software-a-medida/?email=privado#privado');
  assert.match(env.MMJ.origen,/Desde: Software/);
  assert.doesNotMatch(env.MMJ.origen,/privado/);
});

test('La campaña y la referencia más largas caben en el mensaje de contacto',()=>{
  const query='?utm_medium=paid_social&utm_campaign=procesos&utm_content=pendientes-sin-responsable';
  for (const [ref,src] of [['https://mmjsystems.cl/guias/automatizar-correos-y-planillas/', '&utm_source=instagram'],
                           ['https://www.instagram.com/', '']]) {
    const {env}=setup(undefined,false,ref,query+src);
    assert.match(env.MMJ.origen,/pendientes-sin-responsable/);
    assert.match(env.MMJ.origen,/Desde: Guía Excel|Referencia: Instagram/);
    assert.ok(`\n\nPágina: Estudios jurídicos\n${env.MMJ.origen}`.length+1850<=2000);
  }
});

test('Cursos mantiene el espacio del pie debajo de las preferencias',()=>{
  const {env,tags,buttons}=setup();
  assert.ok(tags.indexOf(env.document.querySelector('footer'))>tags.indexOf(buttons[2]));
});

for (const type of ['storage','pageshow']) {
  test(`Se respeta el rechazo de otra pestaña en ${type}`,()=>{
    const {env,buttons,saved}=setup();
    buttons[0].onclick();
    const count=env.dataLayer.length;
    saved.set('mmj.analytics.v1','no');
    env.listeners[type]({persisted:true,key:'mmj.analytics.v1',newValue:'no'});
    env.MMJ.evento('generate_lead');
    assert.equal(env['ga-disable-G-TEST123456'],true);
    assert.equal(env.dataLayer.length,count);
    assert.equal(saved.get('mmj.analytics.v1'),'no');
  });
}

test('Un error de estadísticas no interrumpe el contacto',()=>{
  const {env,buttons}=setup();
  buttons[0].onclick();
  env.dataLayer.push=()=>{throw Error('bloqueado')};
  assert.doesNotThrow(()=>env.MMJ.evento('generate_lead'));
});
