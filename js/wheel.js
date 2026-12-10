/* Valour: a horizontal ring picker, like the camera mode selector on a phone.
   The chosen item sits in the middle; the others curve away and fade on both sides.
   Swipe (touch), drag (mouse), click an item, or use the arrow keys. It snaps to the nearest item
   and calls onSelect(value) once it comes to rest on a new one.
   Usage: var w = ValourWheel(el, { label: 'Genre', onSelect: fn }); w.set([{ value, label, count, dim }], value); w.hint('text') */
(function () {
  'use strict';
  var ANGLE = 38, DEPTH = 40;
  var COPIES = 5, MID = 2; // the list is repeated so it loops like a ring; the middle copy is the real one

  window.ValourWheel = function (host, opt) {
    host.classList.add('wh');
    host.innerHTML = '<div class="wh-track" tabindex="0" role="listbox" aria-label="' + (opt.label || '') + '"></div><p class="wh-hint" hidden></p><span class="wh-mark" aria-hidden="true"></span>';
    var track = host.querySelector('.wh-track'), hintEl = host.querySelector('.wh-hint');
    var items = [], btns = [], sel = -1, key = null, raf = 0, settleT = 0, drag = null, lastDrag = 0, live = -1;

    function centerOf(i) { var b = btns[i]; return b.offsetLeft + b.offsetWidth / 2 - track.clientWidth / 2; }
    function nearest() {
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bd = Infinity;
      btns.forEach(function (b, i) { var d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function paint() {
      raf = 0;
      if (!btns.length) return;
      var half = track.clientWidth / 2, mid = track.scrollLeft + half;
      btns.forEach(function (b) {
        var d = (b.offsetLeft + b.offsetWidth / 2 - mid) / half; // -1 … 1 across the visible width
        var a = Math.max(-1.25, Math.min(1.25, d)), ad = Math.abs(a);
        b.style.transform = 'perspective(700px) translateZ(' + (-ad * ad * DEPTH).toFixed(1) + 'px) rotateY(' + (-a * ANGLE).toFixed(2) + 'deg)';
        b.style.opacity = Math.max(0.55, 1 - ad * 0.4).toFixed(3);
      });
      var n = nearest();
      if (n !== live) { if (btns[live]) btns[live].classList.remove('on'); btns[n].classList.add('on'); live = n; }
    }
    function queue() { if (!raf) raf = requestAnimationFrame(paint); }
    function go(i, instant) {
      i = Math.max(0, Math.min(btns.length - 1, i));
      track.scrollTo({ left: centerOf(i), behavior: instant ? 'auto' : 'smooth' });
      queue();
    }
    function mark(r) { btns.forEach(function (b, k) { b.setAttribute('aria-selected', k === MID * items.length + r ? 'true' : 'false'); }); }
    function settle() {
      if (drag || !btns.length) return;
      var i = nearest(), n = items.length, r = i % n;
      if (Math.abs(track.scrollLeft - centerOf(i)) > 2) { go(i); return; }
      // resting on a copy: hop to the same item in the middle copy without any visible change
      if (i < MID * n || i >= (MID + 1) * n) { track.scrollLeft += centerOf(MID * n + r) - centerOf(i); queue(); }
      if (r !== sel) {
        sel = r; mark(r);
        if (opt.onSelect) opt.onSelect(items[r].value);
      }
    }

    track.addEventListener('scroll', function () { queue(); clearTimeout(settleT); settleT = setTimeout(settle, 140); }, { passive: true });
    window.addEventListener('resize', function () { if (sel >= 0) go(MID * items.length + sel, true); queue(); });

    // mouse: drag the ring sideways (touch screens already swipe natively)
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !btns.length) return;
      drag = { x: e.clientX, sl: track.scrollLeft, moved: false, id: e.pointerId };
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; track.classList.add('drag'); try { track.setPointerCapture(drag.id); } catch (x) {} }
      if (drag.moved) track.scrollLeft = drag.sl - dx;
    });
    function endDrag() {
      if (!drag) return;
      var moved = drag.moved; drag = null;
      track.classList.remove('drag');
      if (moved) { lastDrag = Date.now(); go(nearest()); }
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('lostpointercapture', endDrag);

    track.addEventListener('click', function (e) {
      var b = e.target.closest('.wh-i'); if (!b || Date.now() - lastDrag < 250) return;
      go(btns.indexOf(b));
    });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(nearest() + (e.key === 'ArrowRight' ? 1 : -1)); }
      else if (e.key === 'Home') { e.preventDefault(); go(MID * items.length); }
      else if (e.key === 'End') { e.preventDefault(); go((MID + 1) * items.length - 1); }
    });

    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    return {
      // items: [{ value, label, count, dim }]; value: the chosen one
      set: function (list, value) {
        hintEl.hidden = true; track.hidden = false; host.classList.remove('off');
        var k = JSON.stringify(list);
        var idx = Math.max(0, list.map(function (x) { return x.value; }).indexOf(value));
        if (k !== key) {
          var first = key === null;
          key = k; items = list;
          var html = '';
          for (var c = 0; c < COPIES; c++) {
            html += list.map(function (x, i) {
              return '<button type="button" class="wh-i' + (x.dim ? ' dim' : '') + '" role="option"' + (c === MID ? ' aria-selected="' + (i === idx) + '"' : ' aria-hidden="true"') + ' tabindex="-1">' +
                '<span>' + esc(x.label) + '</span>' + (x.count != null ? '<sup>' + x.count + '</sup>' : '') + '</button>';
            }).join('');
          }
          track.innerHTML = html;
          btns = Array.prototype.slice.call(track.children);
          live = -1; sel = idx;
          go(MID * list.length + idx, true); paint();
          if (!first) { host.classList.remove('in'); void host.offsetWidth; host.classList.add('in'); }
          return;
        }
        if (idx !== sel) { sel = idx; mark(idx); go(MID * items.length + idx, true); }
      },
      // no choices yet: show a quiet line instead of the ring
      hint: function (text) {
        if (key === '#hint:' + text) return;
        key = '#hint:' + text; items = []; btns = []; sel = -1; live = -1;
        track.innerHTML = ''; track.hidden = true;
        hintEl.textContent = text; hintEl.hidden = false; host.classList.add('off');
        host.classList.remove('in'); void host.offsetWidth; host.classList.add('in');
      }
    };
  };
})();
