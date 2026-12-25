/* Valour: a horizontal ring picker, like the camera mode selector on a phone.
   Every item sits once on a real ring: the chosen one in the middle, its neighbours curving away and fading
   on both sides, and the ring wraps around (no item is ever shown twice).
   Swipe or drag it, click an item, scroll sideways on a trackpad, or use the arrow keys. It snaps to the
   nearest item and calls onSelect(value) once it comes to rest on a new one.
   Usage: var w = ValourWheel(el, { label: 'Genre', onSelect: fn }); w.set([{ value, label, count, dim }], value); w.hint('text')
   opt.grip adds a ribbed grip under the ring, like the zoom ring of a camera lens: dragging it turns the ring by even
   steps (GRIP px per item, however long the names are), and a tap on its left or right half moves one item. */
(function () {
  'use strict';
  var GAP = 6; // extra space between items, px
  var GRIP = 56, RIB = 7; // grip strip: finger travel per item and space between ribs, px

  window.ValourWheel = function (host, opt) {
    host.classList.add('wh');
    host.innerHTML = '<div class="wh-track" tabindex="0" role="listbox" aria-label="' + (opt.label || '') + '"></div><p class="wh-hint" hidden></p><span class="wh-mark" aria-hidden="true"></span>';
    var track = host.querySelector('.wh-track'), hintEl = host.querySelector('.wh-hint');
    var items = [], btns = [], centers = [], C = 0, pos = 0, sel = -1, key = null, live = -1;
    var R = 120, grip = null, gripW = 0, gripH = 0, dpr = 1;
    if (opt.grip) {
      host.classList.add('has-grip');
      grip = document.createElement('canvas');
      grip.className = 'wh-grip'; grip.setAttribute('aria-hidden', 'true'); // the ring itself is the accessible control
      host.parentNode.insertBefore(grip, host.nextSibling);
    }
    var anim = 0, drag = null, lastDrag = 0, wheelT = 0;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // signed distance round the ring, -C/2 … C/2
    function wrap(d) { if (!C) return d; d = ((d % C) + C) % C; return d > C / 2 ? d - C : d; }
    function measure() {
      var s = 0;
      centers = btns.map(function (b) { var w = b.offsetWidth + GAP; var c = s + w / 2; s += w; return c; });
      C = s;
      R = Math.max(120, track.clientWidth / 2);
      sizeGrip();
    }
    // the ring position as an item number (2.5 = halfway between items 2 and 3), and back; both keep counting past a full turn
    function span(i) { return i + 1 < centers.length ? centers[i + 1] - centers[i] : C - centers[i] + centers[0]; }
    function toIndex(p) {
      var turn = Math.floor((p - centers[0]) / C), rest = p - turn * C, i = centers.length - 1;
      while (i > 0 && centers[i] > rest) i--;
      return turn * centers.length + i + (rest - centers[i]) / span(i);
    }
    function toPos(f) {
      var n = centers.length, k = Math.floor(f), turn = Math.floor(k / n), i = k - turn * n;
      return turn * C + centers[i] + (f - k) * span(i);
    }
    function sizeGrip() {
      if (!grip) return;
      dpr = Math.min(3, window.devicePixelRatio || 1); gripW = grip.clientWidth; gripH = grip.clientHeight;
      grip.width = Math.round(gripW * dpr); grip.height = Math.round(gripH * dpr);
    }
    // the lens barrel seen slightly from above: rubber ribs that close up and darken as they turn away at both ends,
    // and on the thin collar above them one white mark per item, which meets the fixed index line when it is chosen
    function paintGrip() {
      if (!grip || !gripW) return;
      var g = grip.getContext('2d'), W = gripW, r = W / 2 * 1.03, off = btns.length ? toIndex(pos) * GRIP : 0;
      var TOP = 9, H = 30, BOW = 5, reach = r * Math.asin(1 / 1.03), k, a, c, x, y, w;
      function bow(px) { var q = (px - W / 2) / r; return BOW * (1 - Math.sqrt(Math.max(0, 1 - q * q))); }
      function edge(y0) { g.beginPath(); for (var i = 0; i <= 40; i++) g.lineTo(W * i / 40, y0 + bow(W * i / 40)); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, gripH);
      // grooves
      edge(TOP); for (k = 40; k >= 0; k--) g.lineTo(W * k / 40, TOP + H + bow(W * k / 40));
      g.closePath(); g.fillStyle = '#080808'; g.fill();
      // ribs: a lit left edge and a softer face
      for (k = Math.ceil((off - reach) / RIB); k * RIB < off + reach; k++) {
        a = (k * RIB - off) / r; c = Math.cos(a); x = W / 2 + r * Math.sin(a); y = TOP + bow(x); w = RIB * 0.62 * c;
        var l = Math.round(26 + 62 * c * c);
        g.fillStyle = 'rgb(' + l + ',' + l + ',' + (l + 1) + ')'; g.fillRect(x - w / 2, y + 0.5, w, H - 1);
        l = Math.round(40 + 112 * c * c);
        g.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'; g.fillRect(x - w / 2, y + 0.5, Math.min(1, w * 0.3), H - 1);
      }
      // light falls on the upper part of the barrel
      var sh = g.createLinearGradient(0, TOP, 0, TOP + H + BOW);
      sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(0.14, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(0,0,0,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.72)');
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, W, gripH); g.globalCompositeOperation = 'source-over';
      // thin machined rims
      g.lineWidth = 0.75;
      edge(TOP - 0.5); g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke();
      edge(TOP + H + 0.5); g.strokeStyle = 'rgba(255,255,255,.12)'; g.stroke();
      // item marks on the collar
      if (btns.length) for (k = Math.ceil((off - reach) / GRIP); k * GRIP < off + reach; k++) {
        a = (k * GRIP - off) / r; x = W / 2 + r * Math.sin(a);
        g.fillStyle = 'rgba(255,255,255,' + (0.7 * Math.cos(a)).toFixed(3) + ')'; g.fillRect(x - 0.5, 3 + bow(x), 1, 4);
      }
    }
    function nearest() {
      var best = 0, bd = Infinity;
      centers.forEach(function (c, i) { var d = Math.abs(wrap(c - pos)); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function paint() {
      if (!btns.length) return;
      paintGrip();
      btns.forEach(function (b, i) {
        var d = wrap(centers[i] - pos), t = d / R;
        var hidden = Math.abs(t) > 1.35;
        var a = Math.max(-1.35, Math.min(1.35, t));
        var x = R * Math.sin(a * 0.95) / Math.sin(0.95); // items bunch up towards the edges, like a drum
        var ang = a * 40, z = -a * a * 50;
        // on a short ring the item passing round the back fades out instead of jumping sides
        var back = C ? Math.max(0, Math.min(1, (C / 2 - Math.abs(d)) / Math.max(1, C * 0.14))) : 1;
        b.style.transform = 'translate(-50%,-50%) translateX(' + x.toFixed(1) + 'px) perspective(700px) translateZ(' + z.toFixed(1) + 'px) rotateY(' + (-ang).toFixed(2) + 'deg)';
        b.style.opacity = hidden ? '0' : (Math.max(0, Math.min(1, 1.15 - Math.abs(a) * 0.55)) * back).toFixed(3);
        b.style.visibility = hidden ? 'hidden' : '';
      });
      var n = nearest();
      if (n !== live) {
        if (btns[live]) btns[live].classList.remove('on', 'tick');
        btns[n].classList.add('on');
        if (live >= 0 && (drag || anim)) tick(btns[n]);
        live = n;
      }
    }
    // a small "click" each time an item passes the centre: a vibration where the phone allows it (Android)
    // and a tiny pop of the item everywhere.
    function tick(b) {
      b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick');
      try { if (navigator.vibrate) navigator.vibrate(6); } catch (x) {}
    }
    // iPhone: Safari has no vibration, but tapping a "switch" checkbox gives the system haptic (iOS 18+).
    // It only works straight from a touch (a tap or lifting the finger), never in the middle of a swipe.
    var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function iosHaptic() {
      if (!IOS) return;
      try {
        var l = document.createElement('label'), c = document.createElement('input');
        c.type = 'checkbox'; c.setAttribute('switch', ''); l.appendChild(c);
        l.style.display = 'none'; l.setAttribute('aria-hidden', 'true');
        document.body.appendChild(l); l.click(); document.body.removeChild(l);
      } catch (x) {}
    }
    function stop() { if (anim) cancelAnimationFrame(anim); anim = 0; }
    function animateTo(target, done) {
      stop();
      var from = pos, dist = target - from, t0 = performance.now(), dur = reduce ? 1 : Math.min(700, 320 + Math.abs(dist) * 0.9);
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        pos = from + dist * e; paint();
        if (k < 1) anim = requestAnimationFrame(step); else { anim = 0; pos = target; paint(); if (done) done(); }
      })(t0);
    }
    function settle() {
      var i = nearest();
      pos = centers[i]; paint();
      if (i !== sel) {
        sel = i;
        btns.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
        if (opt.onSelect) opt.onSelect(items[i].value);
      }
    }
    function go(i) { animateTo(pos + wrap(centers[i] - pos), settle); } // the short way round
    function jump(i) { stop(); pos = centers[i]; paint(); }

    // drag / swipe the ring or its grip strip (mouse, touch and pen); a mostly vertical move is left to the page
    function draggable(el) {
      var isGrip = el === grip;
      el.addEventListener('pointerdown', function (e) {
        if (!btns.length || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
        stop();
        drag = { x: e.clientX, y: e.clientY, p: pos, moved: false, id: e.pointerId, hist: [[performance.now(), e.clientX]] };
      });
      el.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved) {
          if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag = null; go(nearest()); return; }
          if (Math.abs(dx) < 5) return;
          drag.moved = true; el.classList.add('drag');
          drag.x = e.clientX; dx = 0; // start from here, so the first few px don't jump
          try { el.setPointerCapture(drag.id); } catch (x) {}
        }
        pos = isGrip ? toPos(toIndex(drag.p) - dx / GRIP) : drag.p - dx; paint();
        drag.hist.push([performance.now(), e.clientX]); if (drag.hist.length > 6) drag.hist.shift();
      });
      function endDrag(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null; el.classList.remove('drag');
        if (!d.moved) { if (Math.abs(wrap(centers[nearest()] - pos)) > 0.5) go(nearest()); return; } // caught mid-turn: finish the snap
        lastDrag = Date.now();
        var h = d.hist, a = h[0], b = h[h.length - 1];
        var v = b[0] > a[0] && performance.now() - b[0] < 80 ? (b[1] - a[1]) / (b[0] - a[0]) : 0; // px per ms; 0 if the finger rested before lifting
        if (isGrip) { // a flick carries on a little, at most two items
          animateTo(toPos(Math.round(toIndex(pos) - Math.max(-2, Math.min(2, v * 160 / GRIP)))), settle);
          return;
        }
        var now = pos; var cap = Math.min(120, C / 5); pos = now - Math.max(-cap, Math.min(cap, v * 160)); var i = nearest(); var aim = pos; pos = now;
        animateTo(aim + wrap(centers[i] - aim), settle);
      }
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('touchend', function () { if (Date.now() - lastDrag < 300) iosHaptic(); });
      el.addEventListener('pointercancel', endDrag);
      el.addEventListener('lostpointercapture', endDrag);
    }
    draggable(track);
    if (grip) {
      draggable(grip);
      grip.addEventListener('click', function (e) {
        if (!btns.length || Date.now() - lastDrag < 250) return;
        iosHaptic();
        var n = btns.length, box = grip.getBoundingClientRect();
        go((nearest() + (e.clientX > box.left + box.width / 2 ? 1 : n - 1)) % n);
      });
    }

    // sideways trackpad scroll
    track.addEventListener('wheel', function (e) {
      if (!btns.length || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); stop();
      pos += e.deltaX; paint();
      clearTimeout(wheelT); wheelT = setTimeout(function () { go(nearest()); }, 120);
    }, { passive: false });

    track.addEventListener('click', function (e) {
      var b = e.target.closest('.wh-i'); if (!b || Date.now() - lastDrag < 250) return;
      iosHaptic();
      go(btns.indexOf(b));
    });
    track.addEventListener('keydown', function (e) {
      var n = btns.length; if (!n) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go((nearest() + (e.key === 'ArrowRight' ? 1 : n - 1)) % n); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(n - 1); }
    });
    function remeasure() { if (!btns.length) { sizeGrip(); paintGrip(); } else if (!anim && !drag) { measure(); jump(sel >= 0 ? sel : 0); } }
    window.addEventListener('resize', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    return {
      // items: [{ value, label, count, dim }]; value: the chosen one
      set: function (list, value) {
        hintEl.hidden = true; track.hidden = false; host.classList.remove('off'); if (grip) grip.classList.remove('off');
        var k = JSON.stringify(list);
        var idx = Math.max(0, list.map(function (x) { return x.value; }).indexOf(value));
        if (k !== key) {
          var first = key === null;
          key = k; items = list;
          track.innerHTML = list.map(function (x, i) {
            return '<button type="button" class="wh-i' + (x.dim ? ' dim' : '') + '" role="option" aria-selected="' + (i === idx) + '" tabindex="-1">' +
              '<span>' + esc(x.label) + '</span>' + (x.count != null ? '<sup>' + x.count + '</sup>' : '') + '</button>';
          }).join('');
          btns = Array.prototype.slice.call(track.children);
          live = -1; sel = idx;
          measure(); jump(idx);
          if (!first) { host.classList.remove('in'); void host.offsetWidth; host.classList.add('in'); }
          return;
        }
        if (idx !== sel && !drag) { sel = idx; btns.forEach(function (b, i) { b.setAttribute('aria-selected', i === idx ? 'true' : 'false'); }); go(idx); }
      },
      // no choices yet: show a quiet line instead of the ring
      hint: function (text) {
        if (key === '#hint:' + text) return;
        stop();
        key = '#hint:' + text; items = []; btns = []; centers = []; C = 0; sel = -1; live = -1;
        track.innerHTML = ''; track.hidden = true;
        hintEl.textContent = text; hintEl.hidden = false; host.classList.add('off');
        if (grip) { grip.classList.add('off'); sizeGrip(); paintGrip(); }
        host.classList.remove('in'); void host.offsetWidth; host.classList.add('in');
      }
    };
  };
})();
