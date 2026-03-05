/* =============================================
   SAQUIMI — Landing Page Script
   ============================================= */

/* --- dataLayer (GTM) ---
   Inicializa dataLayer antes de cualquier push
   para que funcione aunque GTM no esté cargado.
   ----------------------------------------- */
window.dataLayer = window.dataLayer || [];
function gtmPush(eventName, params) {
  window.dataLayer.push(Object.assign({ event: eventName }, params || {}));
}

/* --- UTM / Click-ID capture & persistence ---
   Captura parámetros de Google Ads, Meta, TikTok,
   Microsoft y LinkedIn; los preserva en sessionStorage
   y los expone para formularios, WhatsApp y dataLayer.

   Parámetros cubiertos:
     Google Ads:   gclid, gbraid, wbraid
     Meta Ads:     fbclid
     TikTok Ads:   ttclid
     Microsoft:    msclkid
     LinkedIn:     li_fat_id
     UTM estándar: utm_source/medium/campaign/content/term
   ----------------------------------------- */
(function () {
  const UTM_KEYS = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
    'gclid', 'gbraid', 'wbraid',
    'fbclid', 'ttclid', 'msclkid', 'li_fat_id'
  ];
  const params = new URLSearchParams(window.location.search);
  const stored = {};

  UTM_KEYS.forEach(function (key) {
    const val = params.get(key);
    if (val) {
      sessionStorage.setItem(key, val);
      stored[key] = val;
    }
  });

  // Expone helper global para leer UTMs guardados
  window.getUtms = function () {
    const out = {};
    UTM_KEYS.forEach(function (key) {
      const v = sessionStorage.getItem(key);
      if (v) out[key] = v;
    });
    return out;
  };

  // Inyecta UTMs como campos ocultos en ambos formularios
  window.addEventListener('DOMContentLoaded', function () {
    var utms = window.getUtms();
    ['contactForm', 'heroContactForm'].forEach(function (formId) {
      var form = document.getElementById(formId);
      if (!form) return;
      Object.keys(utms).forEach(function (key) {
        var hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = key;
        hidden.value = utms[key];
        form.appendChild(hidden);
      });
    });
  });
})();

/* --- Navbar scroll shadow + hide/show en móvil --- */
const navbar = document.getElementById('navbar');
var lastScrollY = window.scrollY;
window.addEventListener('scroll', function () {
  var currentY = window.scrollY;
  navbar.classList.toggle('scrolled', currentY > 50);

  // En móvil/tablet: ocultar al bajar, mostrar al subir
  if (window.innerWidth <= 1024) {
    if (currentY > lastScrollY && currentY > 120) {
      navbar.classList.add('nav-hidden');
    } else {
      navbar.classList.remove('nav-hidden');
    }
  } else {
    navbar.classList.remove('nav-hidden');
  }

  lastScrollY = currentY;
});

/* --- Smooth scroll para enlaces internos ---
   Animación propia con rAF + easeInOutCubic.
   Independiente del comportamiento del navegador
   y de scroll-behavior CSS. Duración: 700ms.
   ----------------------------------------- */
function saquimiScrollTo(targetY, duration) {
  var startY = window.scrollY;
  var diff   = targetY - startY;
  if (Math.abs(diff) < 2) return;          // ya está ahí
  var startTime = null;
  function ease(t) {                        // easeInOutCubic
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function step(ts) {
    if (!startTime) startTime = ts;
    var elapsed  = ts - startTime;
    var progress = Math.min(elapsed / duration, 1);
    window.scrollTo(0, startY + diff * ease(progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

document.addEventListener('click', function (e) {
  var a = e.target.closest('a[href^="#"]');
  if (!a) return;
  var hash = a.getAttribute('href');
  if (!hash || hash === '#') return;
  var target = document.querySelector(hash);
  if (!target) return;
  e.preventDefault();
  var navH = navbar ? navbar.offsetHeight : 70;
  var top  = target.getBoundingClientRect().top + window.scrollY - navH;
  saquimiScrollTo(top, 700);
  if (history.pushState) history.pushState(null, '', hash);
});

/* --- Hamburger menu --- */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
let menuOpen = false;

hamburger.addEventListener('click', function () {
  menuOpen = !menuOpen;
  mobileMenu.classList.toggle('open', menuOpen);
  if (menuOpen) gtmPush('menu_open', { menu_type: 'mobile' });
  const spans = hamburger.querySelectorAll('span');
  if (menuOpen) {
    spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
    spans[1].style.opacity = '0';
    spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
  } else {
    spans.forEach(function (s) { s.style.transform = ''; s.style.opacity = ''; });
  }
});

function closeMobile() {
  menuOpen = false;
  mobileMenu.classList.remove('open');
  hamburger.querySelectorAll('span').forEach(function (s) { s.style.transform = ''; s.style.opacity = ''; });
}

/* --- Reveal on scroll --- */
/* Elementos ya visibles al cargar: aparecen instantáneamente (sin animación).
   Elementos que entran al hacer scroll: animación suave desde abajo.
   Esto evita la disonancia de ver pasos rápidos/lentos al recargar. */
var revealEls = document.querySelectorAll('.reveal');

// Mostrar sin transición los que ya están en vista al cargar
revealEls.forEach(function (el) {
  var r = el.getBoundingClientRect();
  if (r.top < window.innerHeight - 60 && r.bottom > 0) {
    el.style.transition = 'none';
    el.classList.add('visible');
    // Restaurar transición después del primer frame para que scroll funcione
    requestAnimationFrame(function () { el.style.transition = ''; });
  }
});

// Observer para los que entran al hacer scroll
const observer = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    if (e.isIntersecting && !e.target.classList.contains('visible')) {
      e.target.classList.add('visible');
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -80px 0px' });

revealEls.forEach(function (el) {
  if (!el.classList.contains('visible')) observer.observe(el);
});

/* =============================================
   TRACKING GTM / GA4
   Instrumentación completa para triggers de GTM.
   Todos los eventos usan window.dataLayer.push()
   y data-track / data-section attributes del HTML.
   ============================================= */

/* ── CTA click tracking (delegación global) ──
   Captura cualquier elemento con [data-track].
   En GTM: Trigger "Custom Event" → event = cta_click
   Variables sugeridas: {{DLV - cta_id}}, {{DLV - cta_section}}
   ----------------------------------------- */
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-track]');
  if (!el) return;
  var section = el.closest('[data-section]');
  gtmPush('cta_click', {
    cta_id:      el.getAttribute('data-track'),
    cta_text:    (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 80),
    cta_href:    el.href || '',
    cta_section: section ? section.getAttribute('data-section') : ''
  });
});

/* ── Form first interaction ──
   En GTM: Trigger "Custom Event" → event = form_start
   ----------------------------------------- */
['contactForm', 'heroContactForm'].forEach(function (formId) {
  var el = document.getElementById(formId);
  if (!el) return;
  var started = false;
  el.addEventListener('focus', function (e) {
    if (!started && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      started = true;
      gtmPush('form_start', { form_id: formId, form_name: el.dataset.form || 'diagnostico' });
    }
  }, true);
});

/* ── Scroll depth tracking ──
   Fires at 25 / 50 / 75 / 90 %
   En GTM: Trigger "Custom Event" → event = scroll_depth
   Variable sugerida: {{DLV - depth_percent}}
   ----------------------------------------- */
var depthMarkers = [25, 50, 75, 90];
var depthReached = {};
window.addEventListener('scroll', function () {
  var pct = Math.round(((window.scrollY + window.innerHeight) / document.body.scrollHeight) * 100);
  depthMarkers.forEach(function (m) {
    if (!depthReached[m] && pct >= m) {
      depthReached[m] = true;
      gtmPush('scroll_depth', { depth_percent: m });
    }
  });
}, { passive: true });

/* ── Section visibility tracking ──
   Fires once per section when it enters viewport.
   En GTM: Trigger "Custom Event" → event = section_view
   Variable sugerida: {{DLV - section_id}}
   ----------------------------------------- */
var sectionObs = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      gtmPush('section_view', {
        section_id:   entry.target.getAttribute('data-section') || entry.target.id || '',
        section_title: (entry.target.querySelector('h2') || {}).innerText || ''
      });
      sectionObs.unobserve(entry.target);
    }
  });
}, { threshold: 0.3 });
document.querySelectorAll('[data-section]').forEach(function (el) { sectionObs.observe(el); });

/* ── Product card click tracking ──
   En GTM: Trigger "Custom Event" → event = product_view
   Variable sugerida: {{DLV - product_id}}
   ----------------------------------------- */
document.querySelectorAll('[data-product]').forEach(function (card) {
  card.addEventListener('click', function () {
    gtmPush('product_click', { product_id: card.getAttribute('data-product') });
  });
});

/* ── FAQ interaction tracking ──
   En GTM: Trigger "Custom Event" → event = faq_open
   Variable sugerida: {{DLV - faq_question}}
   ----------------------------------------- */
document.querySelectorAll('.faq-question').forEach(function (q) {
  q.addEventListener('click', function () {
    gtmPush('faq_open', {
      faq_question: (q.innerText || '').trim().slice(0, 100)
    });
  });
});

/* ── Phone & email click tracking ──
   En GTM: Trigger "Custom Event" → event = contact_click
   Variable sugerida: {{DLV - contact_type}}, {{DLV - contact_value}}
   ----------------------------------------- */
document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
  a.addEventListener('click', function () {
    gtmPush('contact_click', { contact_type: 'telefono', contact_value: a.href.replace('tel:', '') });
  });
});
document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
  a.addEventListener('click', function () {
    gtmPush('contact_click', { contact_type: 'email', contact_value: a.href.replace('mailto:', '') });
  });
});

/* ── Social link tracking ──
   En GTM: Trigger "Custom Event" → event = social_click
   Variable sugerida: {{DLV - social_network}}
   ----------------------------------------- */
document.querySelectorAll('[data-track^="social-"]').forEach(function (a) {
  a.addEventListener('click', function () {
    gtmPush('social_click', {
      social_network: a.getAttribute('data-track').replace('social-', ''),
      social_url: a.href
    });
  });
});

/* ── Favicon canvas crop ──
   Recorta el padding transparente del PNG del isotipo
   y regenera el favicon en 64×64 para que se vea
   más grande en la pestaña del navegador.
   ----------------------------------------- */
(function () {
  var fav = new Image();
  fav.onload = function () {
    var tmp = document.createElement('canvas');
    tmp.width = fav.naturalWidth; tmp.height = fav.naturalHeight;
    var ctx = tmp.getContext('2d');
    ctx.drawImage(fav, 0, 0);
    var d = ctx.getImageData(0, 0, tmp.width, tmp.height).data;
    var x0 = tmp.width, y0 = tmp.height, x1 = 0, y1 = 0;
    for (var y = 0; y < tmp.height; y++) {
      for (var x = 0; x < tmp.width; x++) {
        if (d[(y * tmp.width + x) * 4 + 3] > 10) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    var pad = 6;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(tmp.width  - 1, x1 + pad);
    y1 = Math.min(tmp.height - 1, y1 + pad);
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    c.getContext('2d').drawImage(tmp, x0, y0, x1 - x0, y1 - y0, 0, 0, 64, 64);
    var link = document.getElementById('faviconLink') || document.querySelector("link[rel~='icon']");
    if (link) link.href = c.toDataURL('image/png');
  };
  fav.src = 'assets/img/01. Logotipos/Isotipo original.png';
})();

/* --- Compensar transparencia superior en logos del footer --- */
function compensarTransparenciaLogo(imgEl, callback) {
  if (!imgEl) return;
  function medir() {
    var c = document.createElement('canvas');
    c.width = imgEl.naturalWidth;
    c.height = imgEl.naturalHeight;
    var ctx = c.getContext('2d');
    ctx.drawImage(imgEl, 0, 0);
    var primeraFila = 0;
    for (var y = 0; y < c.height; y++) {
      var data = ctx.getImageData(0, y, c.width, 1).data;
      var tieneContenido = false;
      for (var i = 3; i < data.length; i += 4) {
        if (data[i] > 15) { tieneContenido = true; break; }
      }
      if (tieneContenido) { primeraFila = y; break; }
    }
    callback(primeraFila);
  }
  if (imgEl.complete && imgEl.naturalWidth) medir();
  else imgEl.addEventListener('load', medir);
}

var logoImg = document.querySelector('.footer-logo-img');
var crcImg  = document.querySelector('.footer-crc-img');
var logosRow = document.querySelector('.footer-logos-row');

if (logoImg && logosRow) {
  compensarTransparenciaLogo(logoImg, function(offsetPx) {
    if (offsetPx > 5) {
      var escala = logoImg.offsetWidth / (logoImg.naturalWidth || logoImg.offsetWidth);
      var compensacion = Math.round(offsetPx * escala);
      logosRow.style.marginTop = '-' + compensacion + 'px';
    }
  });
}

/* --- FAQ accordion --- */
document.querySelectorAll('.faq-question').forEach(function (q) {
  q.addEventListener('click', function () {
    const item = q.parentElement;
    const isActive = item.classList.contains('active');
    document.querySelectorAll('.faq-item').forEach(function (i) { i.classList.remove('active'); });
    if (!isActive) item.classList.add('active');
  });
});

/* --- Contact form submit ---
   Envía datos al webhook de Zapier e incluye
   los UTMs capturados automáticamente.
   ----------------------------------------- */

// ─── WEBHOOKS ────────────────────────────────────────────────────────────────
// Reemplaza cada URL con el webhook correcto en Zapier.
// Formulario principal de contacto:
const WEBHOOK_FORM = 'TU_WEBHOOK_ZAPIER_FORM';
// Microformulario del widget de WhatsApp:
const WEBHOOK_WA   = 'TU_WEBHOOK_ZAPIER_MICROFORM';
// ─────────────────────────────────────────────────────────────────────────────

function handleSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('.btn-submit');

  const payload = {
    nombre: form.nombre.value.trim(),
    empresa: form.empresa.value.trim(),
    email: form.email.value.trim(),
    telefono: form.telefono ? form.telefono.value.trim() : '',
    comentarios: form.comentarios ? form.comentarios.value.trim() : '',
    ...window.getUtms(),
    origen: 'landing-saquimi',
    fecha: new Date().toISOString()
  };

  if (WEBHOOK_FORM !== 'TU_WEBHOOK_ZAPIER_FORM') {
    fetch(WEBHOOK_FORM, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(function () { /* fallo silencioso */ });
  }

  gtmPush('form_submit', { form_id: form.id || 'contactForm', form_name: form.dataset.form || 'diagnostico', ...window.getUtms() });

  btn.innerHTML = '<span>✅ ¡Solicitud enviada! Te contactaremos pronto.</span>';
  btn.style.background = 'linear-gradient(135deg, #27A089, #29DEA1)';
  setTimeout(function () {
    btn.innerHTML = '<span>Agenda tu diagnóstico →</span>';
    btn.style.background = '';
    form.reset();
  }, 4000);
}

/* --- WhatsApp widget --- */
let waOpen = false;

function toggleWa() {
  waOpen = !waOpen;
  document.getElementById('waForm').classList.toggle('open', waOpen);
  if (waOpen) gtmPush('wa_widget_open', { widget: 'whatsapp-fab' });
}

function sendWhatsApp() {
  const name = document.getElementById('waName').value.trim();
  const empresa = document.getElementById('waEmpresa').value.trim();
  const email = document.getElementById('waEmail').value.trim();
  const tel = document.getElementById('waTel').value.trim();
  const msg = document.getElementById('waMsg').value.trim();

  if (!name || !empresa || !email || !tel) {
    alert('Por favor completa los campos obligatorios (nombre, empresa, correo y teléfono).');
    return;
  }

  // Incluye UTMs en el mensaje de WhatsApp para rastreo
  const utms = window.getUtms();
  const source = utms.utm_source ? `\n📊 Fuente: ${utms.utm_source}` : '';
  const campaign = utms.utm_campaign ? ` / ${utms.utm_campaign}` : '';

  gtmPush('wa_form_submit', { form_id: 'waForm', form_name: 'widget-wa', ...utms });

  // Envía captura al webhook de Zapier (microformulario WA)
  if (WEBHOOK_WA !== 'TU_WEBHOOK_ZAPIER_MICROFORM') {
    fetch(WEBHOOK_WA, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: name,
        empresa: empresa,
        email: email,
        telefono: tel,
        comentarios: msg,
        ...utms,
        origen: 'widget-wa-saquimi',
        fecha: new Date().toISOString()
      })
    }).catch(function () { /* fallo silencioso */ });
  }

  const phone = 'TUNUMERODEWHATSAPP';
  const lines = [
    'Hola SAQUIMI, les contacto para agendar mi diagnóstico:',
    `👤 Nombre: ${name}`,
    `🏭 Empresa: ${empresa}`,
    `✉️ Correo: ${email}`,
    `📞 Teléfono: ${tel}`,
    msg ? `💬 Consulta: ${msg}` : '',
    source + campaign
  ].filter(Boolean).join('\n');

  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(lines)}`, '_blank', 'noopener,noreferrer');
}

// Cierra el widget al hacer clic fuera
document.addEventListener('click', function (e) {
  const waBtn = document.getElementById('waBtn');
  if (waOpen && waBtn && !waBtn.contains(e.target)) {
    waOpen = false;
    document.getElementById('waForm').classList.remove('open');
  }
});

/* =============================================
   HERO CANVAS — Flowing Water Particles
   Partículas luminosas simulando gotas/flujo de agua
   ============================================= */
(function () {
  var canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  var isMobile = window.innerWidth < 640;
  var count = isMobile ? 30 : 60; // Reducido a la mitad para evitar amontonamiento

  /* Build particle pool */
  var particles = [];
  for (var i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.6 + 0.3, /* Flujo hacia derecha */
      vy: (Math.random() - 0.5) * 0.4 - 0.4, /* y hacia arriba    */
      radius: Math.random() * 2.5 + 0.8,
      alpha: Math.random() * 0.4 + 0.1,
      baseAlpha: Math.random() * 0.4 + 0.1,
      phase: Math.random() * Math.PI * 2
    });
  }

  var t = 0;

  function draw() {
    t += 0.015;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];

      /* Movimiento orgánico como flujo de agua */
      p.x += p.vx + Math.sin(t + p.phase) * 0.35;
      p.y += p.vy + Math.cos(t * 0.8 + p.phase) * 0.25;

      /* Reciclar if goes out of bounds */
      var pad = 20;
      if (p.x > canvas.width + pad) p.x = -pad;
      if (p.x < -pad) p.x = canvas.width + pad;
      if (p.y > canvas.height + pad) p.y = -pad;
      if (p.y < -pad) p.y = canvas.height + pad;

      /* Brillo pulsante estilo gota de agua */
      p.alpha = p.baseAlpha + Math.sin(t * 2.0 + p.phase) * 0.15;
      p.alpha = Math.max(0.05, Math.min(0.8, p.alpha));

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(41, 222, 161, ' + p.alpha + ')';
      ctx.shadowBlur = p.radius * 4;
      ctx.shadowColor = 'rgba(41, 222, 161, 0.6)';
      ctx.fill();
    }

    /* Conectar partículas cercanas con estelas tipo flujo */
    ctx.shadowBlur = 0;
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var dx = particles[i].x - particles[j].x;
        var dy = particles[i].y - particles[j].y;
        var dist = dx * dx + dy * dy;
        var minDist = isMobile ? 5000 : 10000;

        if (dist < minDist) {
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(41, 222, 161, ' + (0.12 - (dist / minDist) * 0.12) + ')';
          ctx.lineWidth = 0.8;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  draw();
})();

/* =============================================
   TESTIMONIALS CAROUSEL — Apple-style
   ============================================= */
(function () {
  var track = document.getElementById('testimonialsTrack');
  var dotsWrap = document.getElementById('carouselDots');
  var prevBtn = document.getElementById('carouselPrev');
  var nextBtn = document.getElementById('carouselNext');
  if (!track) return;

  var cards = Array.from(track.querySelectorAll('.testimonial-card'));
  var totalCards = cards.length;
  var currentIndex = 0;
  var autoTimer = null;
  var dragStartX = 0;
  var dragCurrentX = 0;
  var isDragging = false;

  /* ── Helpers ── */
  function getVisible() {
    return 1; /* Siempre 1 tarjeta — horizontal en desktop, apilada en móvil */
  }

  function getMaxIndex() {
    return Math.max(0, totalCards - getVisible());
  }

  function getCardWidth() {
    /* offsetWidth + gap (24px = 1.5rem) */
    return cards[0].offsetWidth + 24;
  }

  /* Centra la tarjeta en viewport cuando hay espacio sobrante (móvil/desktop si la tarjeta es muy grande) */
  function getCenterOffset() {
    var viewportW = track.parentElement.clientWidth;
    var cardW = cards[0].offsetWidth;
    return Math.max(0, Math.floor((viewportW - cardW) / 2));
  }

  /* ── Navigate ── */
  function goTo(index) {
    currentIndex = Math.max(0, Math.min(index, getMaxIndex()));
    var offset = getCenterOffset();
    track.style.transform = 'translateX(' + (offset - currentIndex * getCardWidth()) + 'px)';
    updateDots();
    updateArrows();
  }

  function next() { goTo(currentIndex + 1); }
  function prev() { goTo(currentIndex - 1); }

  /* ── Arrows ── */
  function updateArrows() {
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex >= getMaxIndex();
  }
  prevBtn.addEventListener('click', function () { prev(); resetAuto(); });
  nextBtn.addEventListener('click', function () { next(); resetAuto(); });

  /* ── Dots ── */
  function buildDots() {
    dotsWrap.innerHTML = '';
    var count = getMaxIndex() + 1;
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === currentIndex ? ' active' : '');
      dot.setAttribute('aria-label', 'Ir al testimonio ' + (i + 1));
      (function (idx) {
        dot.addEventListener('click', function () { goTo(idx); resetAuto(); });
      })(i);
      dotsWrap.appendChild(dot);
    }
  }

  function updateDots() {
    var dots = dotsWrap.querySelectorAll('.carousel-dot');
    dots.forEach(function (d, i) { d.classList.toggle('active', i === currentIndex); });
  }

  /* ── Autoplay ── */
  function startAuto() {
    autoTimer = setInterval(function () {
      if (currentIndex >= getMaxIndex()) { goTo(0); } else { next(); }
    }, 4500);
  }

  function resetAuto() {
    clearInterval(autoTimer);
    startAuto();
  }

  /* Pause on hover */
  var carousel = document.getElementById('testimonialsCarousel');
  carousel.addEventListener('mouseenter', function () { clearInterval(autoTimer); });
  carousel.addEventListener('mouseleave', startAuto);

  /* ── Touch / drag ── */
  track.addEventListener('touchstart', function (e) {
    dragStartX = e.touches[0].clientX;
    dragCurrentX = dragStartX;
    isDragging = true;
    clearInterval(autoTimer);
  }, { passive: true });

  track.addEventListener('touchmove', function (e) {
    if (!isDragging) return;
    dragCurrentX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', function () {
    if (!isDragging) return;
    isDragging = false;
    var diff = dragStartX - dragCurrentX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); }
    startAuto();
  });

  /* Mouse drag */
  track.addEventListener('mousedown', function (e) {
    dragStartX = e.clientX;
    dragCurrentX = e.clientX;
    isDragging = true;
    track.classList.add('is-dragging');
    clearInterval(autoTimer);
  });
  window.addEventListener('mousemove', function (e) {
    if (!isDragging) return;
    dragCurrentX = e.clientX;
  });
  window.addEventListener('mouseup', function () {
    if (!isDragging) return;
    isDragging = false;
    track.classList.remove('is-dragging');
    var diff = dragStartX - dragCurrentX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); }
    startAuto();
  });

  /* ── Responsive rebuild ── */
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      buildDots();
      goTo(Math.min(currentIndex, getMaxIndex()));
    }, 150);
  });

  /* ── Init ── */
  buildDots();
  updateArrows();
  startAuto();
})();

/* =============================================
   PRODUCTOS CAROUSEL (móvil/tablet ≤1024px)
   ============================================= */
(function () {
  var track    = document.getElementById('productosTrack');
  var dotsWrap = document.getElementById('productosDots');
  var prevBtn  = document.getElementById('productosPrev');
  var nextBtn  = document.getElementById('productosNext');
  var viewport = document.querySelector('.productos-viewport');
  if (!track || !viewport) return;

  var cards        = Array.from(track.querySelectorAll('.caso-card'));
  var totalCards   = cards.length;
  var currentIndex = 0;
  var dragStartX   = 0;
  var dragCurrentX = 0;
  var isDragging   = false;
  var isActive     = false;

  function isCarouselMode() { return window.innerWidth <= 1024; }

  function getGap() { return 16; /* 1rem */ }

  function getCardWidth() {
    return cards[0] ? cards[0].offsetWidth + getGap() : 0;
  }

  function getMaxIndex() { return Math.max(0, totalCards - 1); }

  function goTo(index) {
    currentIndex = Math.max(0, Math.min(index, getMaxIndex()));
    /* Centrar la card activa en el viewport */
    var offset = Math.max(0, Math.floor((viewport.clientWidth - cards[0].offsetWidth) / 2));
    track.style.transform = 'translateX(' + (offset - currentIndex * getCardWidth()) + 'px)';
    updateDots();
    updateArrows();
  }

  function next() { goTo(currentIndex + 1); }
  function prev() { goTo(currentIndex - 1); }

  function updateArrows() {
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex >= getMaxIndex();
  }

  function buildDots() {
    dotsWrap.innerHTML = '';
    for (var i = 0; i < totalCards; i++) {
      var dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === currentIndex ? ' active' : '');
      dot.setAttribute('aria-label', 'Producto ' + (i + 1));
      (function (idx) {
        dot.addEventListener('click', function () { goTo(idx); });
      })(i);
      dotsWrap.appendChild(dot);
    }
  }

  function updateDots() {
    var dots = dotsWrap.querySelectorAll('.carousel-dot');
    dots.forEach(function (d, i) { d.classList.toggle('active', i === currentIndex); });
  }

  function activate() {
    if (isActive) return;
    isActive = true;
    buildDots();
    goTo(currentIndex);
  }

  function deactivate() {
    if (!isActive) return;
    isActive = false;
    track.style.transform = '';
    currentIndex = 0;
    dotsWrap.innerHTML = '';
  }

  function checkMode() {
    if (isCarouselMode()) { activate(); } else { deactivate(); }
  }

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  /* Touch */
  track.addEventListener('touchstart', function (e) {
    if (!isActive) return;
    dragStartX = e.touches[0].clientX;
    dragCurrentX = dragStartX;
    isDragging = true;
  }, { passive: true });

  track.addEventListener('touchmove', function (e) {
    if (!isDragging || !isActive) return;
    dragCurrentX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', function () {
    if (!isDragging || !isActive) return;
    isDragging = false;
    var diff = dragStartX - dragCurrentX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); }
  });

  /* Mouse drag */
  track.addEventListener('mousedown', function (e) {
    if (!isActive) return;
    dragStartX   = e.clientX;
    dragCurrentX = e.clientX;
    isDragging   = true;
    track.classList.add('is-dragging');
  });
  window.addEventListener('mousemove', function (e) {
    if (!isDragging) return;
    dragCurrentX = e.clientX;
  });
  window.addEventListener('mouseup', function () {
    if (!isDragging) return;
    isDragging = false;
    track.classList.remove('is-dragging');
    var diff = dragStartX - dragCurrentX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); }
  });

  /* Resize */
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      checkMode();
      if (isActive) goTo(Math.min(currentIndex, getMaxIndex()));
    }, 150);
  });

  checkMode();
})();

/* =============================================
   PRIVACY MODAL
   ============================================= */
var privacyRafId = null;

function openPrivacyModal() {
  var overlay = document.getElementById('privacyModal');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  startPrivacyCanvas();
}

function closePrivacyModal() {
  var overlay = document.getElementById('privacyModal');
  overlay.classList.remove('open');
  document.body.style.overflow = '';
  if (privacyRafId) { cancelAnimationFrame(privacyRafId); privacyRafId = null; }
}

function closePrivacyOnBg(e) {
  if (e.target === document.getElementById('privacyModal')) closePrivacyModal();
}

/* Escape key closes modal */
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closePrivacyModal();
});

/* Mini molecule canvas for the modal background */
function startPrivacyCanvas() {
  var canvas = document.getElementById('privacyCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = canvas.parentElement.offsetWidth;
    canvas.height = canvas.parentElement.offsetHeight;
  }
  resize();

  var mols = [];
  for (var i = 0; i < 14; i++) {
    mols.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.14,
      angle: Math.random() * Math.PI * 2,
      va: (Math.random() - 0.5) * 0.007,
      scale: Math.random() * 0.5 + 0.3,
      phase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.07 + 0.03
    });
  }

  var t = 0;

  function drawM(alpha, scale) {
    var halfA = 52.25 * Math.PI / 180;
    var bond = 22 * scale, oR = 8 * scale, hR = 5 * scale;
    var h1x = Math.sin(halfA) * bond, h1y = -Math.cos(halfA) * bond;
    var h2x = -Math.sin(halfA) * bond, h2y = h1y;
    ctx.strokeStyle = 'rgba(41,222,161,' + (alpha * 0.8) + ')';
    ctx.lineWidth = 1.5 * scale; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h1x, h1y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h2x, h2y); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, oR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(41,222,161,' + alpha + ')'; ctx.fill();
    ctx.beginPath(); ctx.arc(h1x, h1y, hR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(233,239,244,' + (alpha * 0.7) + ')'; ctx.fill();
    ctx.beginPath(); ctx.arc(h2x, h2y, hR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(233,239,244,' + (alpha * 0.7) + ')'; ctx.fill();
  }

  function loop() {
    t += 0.004;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < mols.length; i++) {
      var m = mols[i];
      m.x += m.vx + Math.sin(t * 0.5 + m.phase) * 0.1;
      m.y += m.vy + Math.cos(t * 0.4 + m.phase) * 0.09;
      m.angle += m.va;
      if (m.x < -50) m.x = canvas.width + 50;
      if (m.x > canvas.width + 50) m.x = -50;
      if (m.y < -50) m.y = canvas.height + 50;
      if (m.y > canvas.height + 50) m.y = -50;
      var a = m.alpha + Math.sin(t * 1.1 + m.phase) * 0.02;
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.angle);
      drawM(Math.max(0.02, Math.min(0.12, a)), m.scale);
      ctx.restore();
    }
    privacyRafId = requestAnimationFrame(loop);
  }
  loop();
}
