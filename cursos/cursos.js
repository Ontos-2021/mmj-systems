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
    var pais = limpiar(d.pais).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (limpiar(d.curso) === ABU && pais && pais !== 'chile') errores.push('pais');
    return errores;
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
        'Modalidad: ' + ({ presencial: 'Presencial (Santiago)', mixta: 'Mixta (1.ª clase presencial, lugar a confirmar; resto online)' }[d.modalidad] || 'Online en vivo'),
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

  var api = { validar: validar, construirMensaje: construirMensaje, mailtoUrl: mailtoUrl, whatsappUrl: whatsappUrl,
    modalidadPara: modalidadPara, estadoModalidades: estadoModalidades };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  document.documentElement.classList.remove('no-js');
  var form = document.getElementById('preinscripcion');
  if (!form) return;
  var estado = document.getElementById('form-estado');
  var btnWa = document.getElementById('btn-whatsapp');
  if (btnWa && WHATSAPP) btnWa.hidden = false;
  var etiquetas = { nombre: 'tu nombre', correo: 'tu correo', curso: 'el curso', modalidad: 'la modalidad',
    pais: 'el país (Abu aprende IA por ahora es solo en Chile)' };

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
    if (canal === 'wa') {
      estado.textContent = 'Abriendo WhatsApp con tu mensaje listo…';
      window.open(whatsappUrl(d), '_blank', 'noopener');
    } else {
      estado.textContent = 'Abrimos tu correo con el mensaje listo: solo tienes que enviarlo. Si no se abre, escríbenos a ' + DESTINO + '.';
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
})();
