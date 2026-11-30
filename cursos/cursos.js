(function () {
  'use strict';
  var DESTINO = 'clientes@mmjsystems.cl';
  var WHATSAPP = '56995391961'; // Solo dígitos con código de país. Vacío = sin botón.

  var ABU = 'Abu aprende IA';

  function limpiar(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 300); }

  function validar(d) {
    var errores = [];
    if (limpiar(d.nombre).length < 2) errores.push('nombre');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpiar(d.correo))) errores.push('correo');
    if (!limpiar(d.curso)) errores.push('curso');
    if (['online', 'presencial', 'mixta'].indexOf(d.modalidad) < 0) errores.push('modalidad');
    else if ((limpiar(d.curso) === ABU) !== (d.modalidad === 'mixta')) errores.push('modalidad');
    return errores;
  }

  // Aviso (no bloquea): Abu es solo en Santiago porque la 1.ª clase es presencial; avisa si el país no es Chile.
  function avisoPais(d) {
    if (limpiar(d.curso) !== ABU) return '';
    var p = limpiar(d.pais).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ');
    if (!p || /\b(chile|chilena|chileno|santiago)\b/.test(p) || /^ *(cl|rm) *$/.test(p)) return '';
    return 'Ojo: Abu aprende IA por ahora es solo en Santiago (la primera clase es presencial). Si inscribes a alguien que vive en Santiago, igual te contactamos para coordinar.';
  }

  function construirMensaje(d) {
    return {
      asunto: 'Preinscripción IA desde Cero: ' + limpiar(d.curso),
      cuerpo: [
        'Hola, quiero preinscribirme.', '',
        'Nombre: ' + limpiar(d.nombre),
        'Correo: ' + limpiar(d.correo),
        'País: ' + (limpiar(d.pais) || 'No indicado'),
        'Curso: ' + limpiar(d.curso),
        'Modalidad: ' + ({ presencial: 'Presencial (Santiago)', mixta: 'Mixta (1.ª clase presencial en Santiago, lugar por confirmar; resto online)' }[d.modalidad] || 'Online en vivo'),
        'Comentario: ' + (limpiar(d.comentario) || '—')
      ].join('\n')
    };
  }

  function mailtoUrl(d) {
    var m = construirMensaje(d);
    return 'mailto:' + DESTINO + '?subject=' + encodeURIComponent(m.asunto) + '&body=' + encodeURIComponent(m.cuerpo);
  }

  function whatsappUrl(d) {
    if (!WHATSAPP) return '';
    var m = construirMensaje(d);
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(m.asunto + '\n\n' + m.cuerpo);
  }

  function modalidadPara(curso, actual) {
    if (curso === ABU) return 'mixta';
    return actual === 'mixta' || !actual ? 'online' : actual;
  }

  // Qué radio queda marcado y cuáles se deshabilitan según el curso elegido.
  function estadoModalidades(curso, actual) {
    var marcada = modalidadPara(curso, actual);
    var deshabilitadas = ['online', 'presencial', 'mixta'].filter(function (v) {
      return (marcada === 'mixta') !== (v === 'mixta');
    });
    return { marcada: marcada, deshabilitadas: deshabilitadas };
  }

  // Enlaces por subnicho para anuncios: /cursos/?curso=abu|dia|trabajo|emprender|taller|medida
  var CURSOS_URL = { abu: ABU, dia: 'IA para el día a día', trabajo: 'IA para el trabajo', emprender: 'IA para emprender',
    taller: 'Taller gratuito: ¿Qué es la IA?', medida: 'Curso a medida para mi empresa o grupo' };
  var ANCLAS_URL = { abu: 'curso-abu', dia: 'curso-dia', trabajo: 'curso-trabajo', emprender: 'curso-emprender',
    taller: 'curso-taller', medida: 'como' };

  function claveDesdeUrl(search) {
    var m = /[?&]curso=([a-z]+)(?:&|$)/.exec(String(search || ''));
    return m && Object.prototype.hasOwnProperty.call(CURSOS_URL, m[1]) ? m[1] : '';
  }

  function cursoDesdeUrl(search) {
    var k = claveDesdeUrl(search);
    return k ? CURSOS_URL[k] : '';
  }

  // Desplazamiento vertical (px) de una capa con parallax: 0 cuando el elemento está centrado en la pantalla,
  // en sentido contrario al scroll y con un tope para no destapar los bordes de la imagen.
  function desplazamientoParallax(top, alto, altoPantalla, factor, tope) {
    var d = -((top + alto / 2) - altoPantalla / 2) * factor;
    d = Math.max(-tope, Math.min(tope, d));
    return Math.round(d * 10) / 10 || 0;
  }

  var api = { validar: validar, construirMensaje: construirMensaje, mailtoUrl: mailtoUrl, whatsappUrl: whatsappUrl,
    modalidadPara: modalidadPara, estadoModalidades: estadoModalidades, cursoDesdeUrl: cursoDesdeUrl, avisoPais: avisoPais,
    desplazamientoParallax: desplazamientoParallax };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  document.documentElement.classList.remove('no-js');
  var form = document.getElementById('preinscripcion');
  if (!form) return;
  var estado = document.getElementById('form-estado');
  var btnWa = document.getElementById('btn-whatsapp');
  if (btnWa && WHATSAPP) btnWa.hidden = false;
  var etiquetas = { nombre: 'tu nombre', correo: 'tu correo', curso: 'el curso', modalidad: 'la modalidad' };

  function datos() {
    var f = new FormData(form);
    return { nombre: f.get('nombre'), correo: f.get('correo'), pais: f.get('pais'),
      curso: f.get('curso'), modalidad: f.get('modalidad'), comentario: f.get('comentario') };
  }

  function enviar(canal) {
    var d = datos();
    var err = validar(d);
    if (err.length) {
      estado.textContent = 'Revisa ' + err.map(function (e) { return etiquetas[e]; }).join(', ') + '.';
      var campo = form.querySelector('[name="' + err[0] + '"]');
      if (campo) campo.focus();
      return;
    }
    var aviso = avisoPais(d);
    if (canal === 'wa') {
      estado.textContent = 'Abriendo WhatsApp con tu mensaje listo…' + (aviso ? ' ' + aviso : '');
      window.open(whatsappUrl(d), '_blank', 'noopener');
    } else {
      estado.textContent = 'Abrimos tu correo con el mensaje listo: solo tienes que enviarlo. Si no se abre, escríbenos a ' + DESTINO + '.' + (aviso ? ' ' + aviso : '');
      window.location.href = mailtoUrl(d);
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); enviar('mail'); });
  if (btnWa) btnWa.addEventListener('click', function () { enviar('wa'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-elegir]'), function (b) {
    b.addEventListener('click', function () {
      var sel = form.querySelector('[name="curso"]');
      sel.value = b.getAttribute('data-elegir');
      sincronizarModalidad();
      document.getElementById('inscripcion').scrollIntoView({ behavior: 'smooth' });
      sel.focus({ preventScroll: true });
    });
  });
  function sincronizarModalidad() {
    var curso = form.querySelector('[name="curso"]').value;
    var marcada = form.querySelector('[name="modalidad"]:checked');
    var e = estadoModalidades(curso, marcada ? marcada.value : 'online');
    Array.prototype.forEach.call(form.querySelectorAll('[name="modalidad"]'), function (r) {
      r.disabled = e.deshabilitadas.indexOf(r.value) >= 0;
    });
    var radio = form.querySelector('[name="modalidad"][value="' + e.marcada + '"]');
    if (radio) radio.checked = true;
  }
  sincronizarModalidad();
  form.querySelector('[name="curso"]').addEventListener('change', sincronizarModalidad);
  Array.prototype.forEach.call(document.querySelectorAll('[data-abrir]'), function (a) {
    a.addEventListener('click', function () {
      var det = document.querySelector('#' + a.getAttribute('data-abrir') + ' details');
      if (det) det.open = true;
    });
  });
  // Botones tipo enlace que también eligen curso (p. ej., «Inscribir a mi mamá o mi papá»)
  Array.prototype.forEach.call(document.querySelectorAll('[data-elegir-enlace]'), function (a) {
    a.addEventListener('click', function () {
      form.querySelector('[name="curso"]').value = a.getAttribute('data-elegir-enlace');
      sincronizarModalidad();
      var com = form.querySelector('[name="comentario"]');
      if (com && !com.value) com.value = 'Inscribo a otra persona: ';
    });
  });

  // ?curso=… preselecciona el curso y lleva a su sección
  var clave = claveDesdeUrl(window.location.search);
  if (clave) {
    form.querySelector('[name="curso"]').value = CURSOS_URL[clave];
    sincronizarModalidad();
    var ancla = document.getElementById(ANCLAS_URL[clave]);
    if (ancla && !window.location.hash) setTimeout(function () { ancla.scrollIntoView(); }, 60);
  }

  // Encabezado sólido al bajar y barra fija en celular
  var header = document.querySelector('header.top');
  var barra = document.getElementById('barra-movil');
  var portada = document.querySelector('.hero');
  var seccionForm = document.getElementById('inscripcion');
  var formVisible = false;
  function alScroll() {
    var y = window.scrollY || window.pageYOffset;
    var limite = portada ? portada.offsetHeight * 0.75 : 200;
    if (header) header.classList.toggle('solido', y > 40);
    if (barra) {
      var mostrar = y > limite && !formVisible;
      barra.classList.toggle('visible', mostrar);
      barra.setAttribute('aria-hidden', mostrar ? 'false' : 'true');
      var enlace = barra.querySelector('a');
      if (enlace) enlace.tabIndex = mostrar ? 0 : -1;
    }
  }

  // Parallax suave (se desactiva con «reducir movimiento»)
  var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var capas = reducir ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var pendiente = false;
  function pintar() {
    pendiente = false;
    var vh = window.innerHeight;
    capas.forEach(function (el) {
      var caja = (el.parentElement || el).getBoundingClientRect();
      if (caja.bottom < -200 || caja.top > vh + 200) return;
      var f = parseFloat(el.getAttribute('data-parallax')) || 0.1;
      var tope = caja.height * 0.11;
      el.style.transform = 'translate3d(0,' + desplazamientoParallax(caja.top, caja.height, vh, f, tope) + 'px,0)';
    });
    alScroll();
  }
  function pedir() { if (!pendiente) { pendiente = true; window.requestAnimationFrame(pintar); } }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  pintar();

  // Aparición de bloques al entrar en pantalla
  var aparecen = document.querySelectorAll('.aparece');
  if ('IntersectionObserver' in window && !reducir) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(aparecen, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(aparecen, function (el) { el.classList.add('visto'); });
  }
  // La barra fija se oculta con el formulario a la vista, también con movimiento reducido.
  if ('IntersectionObserver' in window && seccionForm) {
    new IntersectionObserver(function (es) { formVisible = es[0].isIntersecting; alScroll(); }, { threshold: 0.05 })
      .observe(seccionForm);
  }
})();
