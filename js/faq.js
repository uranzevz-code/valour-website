/* FAQ and Terms motion (GSAP, in js/vendor). See the note in copy.css. Plays once, never tied to
   scrolling. Without GSAP or with reduced motion the section simply shows as it is. */
(function () {
  var sec = document.getElementById('faq');
  if (!sec || !window.gsap || !window.ScrollTrigger) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger, window.SplitText, window.DrawSVGPlugin);
  var hasDraw = !!window.DrawSVGPlugin, hasSplit = !!window.SplitText;

  var accs = sec.querySelector('.accs');
  var rows = Array.prototype.slice.call(sec.querySelectorAll('.acc-i'));
  var route = sec.querySelector('.tm-route'), dot = route && route.querySelector('i');
  var qm = sec.querySelector('.tm-qm');

  // the route runs from the first icon to the last one, whatever is open
  function fitRoute() {
    if (!route || rows.length < 2) return;
    var top = rows[0].querySelector('.acc-h'), last = rows[rows.length - 1].querySelector('.acc-h');
    var a = accs.getBoundingClientRect();
    var t1 = top.getBoundingClientRect(), t2 = last.getBoundingClientRect();
    route.style.top = (t1.top + t1.height / 2 - a.top) + 'px';
    route.style.bottom = (a.bottom - (t2.top + t2.height / 2)) + 'px';
  }
  fitRoute();
  window.addEventListener('resize', fitRoute);

  // opening a question: redraw its icon, answer lines rise; keep the route fitted while it opens
  sec.addEventListener('click', function (e) {
    var h = e.target.closest('.acc-h');
    if (!h) return;
    var start = performance.now();
    (function follow() { fitRoute(); if (performance.now() - start < 1000) requestAnimationFrame(follow); })();
    if (still) return;
    setTimeout(function () {
      if (!h.classList.contains('on')) return;
      var icon = h.querySelectorAll('.tm-ic svg > *');
      if (hasDraw) gsap.fromTo(icon, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.9, ease: 'power2.out', stagger: 0.08 });
      var ps = h.parentNode.querySelectorAll('.faq-a p');
      gsap.fromTo(ps, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.1 });
    }, 0);
  });

  if (still) return;

  // entrance, once
  var title = sec.querySelector('.tm-title'), note = sec.querySelector('.tm-note');
  var split = hasSplit ? new SplitText(title, { type: 'chars', mask: 'chars' }) : null;
  var tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  if (qm && hasDraw) tl.fromTo(qm.querySelectorAll('path'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 2.2, ease: 'power2.inOut' }, 0)
                       .fromTo(qm.querySelectorAll('circle'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.8, ease: 'back.out(3)' }, 1.6);
  if (split) tl.from(split.chars, { yPercent: 110, duration: 1.2, stagger: 0.035 }, 0.15);
  else tl.from(title, { opacity: 0, y: 20, duration: 1 }, 0.15);
  if (note) tl.from(note, { opacity: 0, y: 12, duration: 1 }, 0.6);
  tl.from(accs, { borderTopColor: 'rgba(14,14,14,0)', duration: 1.2, ease: 'power2.out' }, 0.7);
  rows.forEach(function (r, k) {
    var at = 0.85 + k * 0.14;
    var line = document.createElement('span'); line.className = 'tm-line'; r.appendChild(line);
    r.style.borderBottomColor = 'transparent';
    tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 1.3, ease: 'expo.inOut', onComplete: function () { r.style.borderBottomColor = ''; line.remove(); } }, at);
    var q = r.querySelector('.tm-q > span:last-child');
    if (q) tl.from(q, { y: 22, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, at + 0.1);
    var plus = r.querySelector('.acc-h > svg');
    if (plus) tl.from(plus, { rotate: -90, opacity: 0, duration: 1, ease: 'power3.out' }, at + 0.2);
    var icon = r.querySelectorAll('.tm-ic svg > *');
    if (hasDraw) tl.fromTo(icon, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2, ease: 'power2.inOut', stagger: 0.06 }, at + 0.15);
  });
  if (route) tl.fromTo(route, { scaleY: 0 }, { scaleY: 1, duration: 1.6, ease: 'power2.inOut' }, 0.9);

  // the dot travels down the route on a slow loop once everything is in place
  if (dot) {
    var travel = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.4 });
    travel.fromTo(dot, { top: '0%', opacity: 0 }, { top: '100%', duration: 4.2, ease: 'sine.inOut' })
          .to(dot, { opacity: 1, duration: 0.5 }, 0)
          .to(dot, { opacity: 0, duration: 0.5 }, 3.7);
    tl.add(function () { travel.play(); }, 2.4);
  }

  // hidden until it plays
  tl.progress(0.0001).pause();
  ScrollTrigger.create({ trigger: sec, start: 'top 75%', once: true, onEnter: function () { tl.play(0); } });
})();
