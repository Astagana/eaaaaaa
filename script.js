(() => {
  const TOTAL = 240; // detik: lama baca seluruh slide sebelum halaman jawaban
  const $ = id => document.getElementById(id);
  const slides = [...document.querySelectorAll('.slide')];
  const bar = $('bar'), count = $('count'), prev = $('prev'), next = $('next'), pauseBtn = $('pause');
  const song = $('song'), mus = $('music'), answer = $('answer'), ctl = $('ctl');
  let i = 0, started = false, paused = false, timer = null, wanted = true;
  const last = slides.length - 1;

  // durasi per slide: 8 detik dasar + sisanya dibagi sesuai jumlah kata, total = 4 menit
  const words = slides.map(s => s.textContent.trim().split(/\s+/).length);
  const timed = last; // semua kecuali slide terakhir
  const base = 8, spare = TOTAL - base * timed;
  const wsum = words.slice(0, timed).reduce((a, b) => a + b, 0);
  const dur = words.map((w, k) => k < timed ? (base + spare * w / wsum) * 1000 : 0);

  count.textContent = '1 / ' + slides.length;

  function schedule() {
    clearTimeout(timer);
    if (!started || paused || i >= last) return;
    timer = setTimeout(() => show(i + 1), dur[i]);
  }
  function show(n) {
    n = Math.max(0, Math.min(last, n));
    slides.forEach((s, k) => { s.classList.toggle('on', k === n); s.classList.toggle('off', k < n); });
    i = n;
    bar.style.width = ((n + 1) / slides.length * 100) + '%';
    count.textContent = (n + 1) + ' / ' + slides.length;
    prev.disabled = n === 0; next.disabled = n === last;
    schedule();
  }
  const go = d => { if (started) show(i + d); };
  next.onclick = e => { e.stopPropagation(); go(1); };
  prev.onclick = e => { e.stopPropagation(); go(-1); };
  pauseBtn.onclick = e => {
    e.stopPropagation();
    paused = !paused; pauseBtn.textContent = paused ? '▶' : '❚❚';
    schedule();
  };

  addEventListener('keydown', e => {
    if (!started || e.target.closest('textarea')) return;
    if (['ArrowRight', ' ', 'PageDown'].includes(e.key) && !e.target.closest('button')) { e.preventDefault(); go(1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) go(-1);
  });
  $('deck').addEventListener('click', e => {
    if (!started || e.target.closest('button,.compose')) return;
    e.clientX > innerWidth * 0.35 ? go(1) : go(-1);
  });
  let x0 = null;
  addEventListener('touchstart', e => { if (e.target.closest('.compose')) { x0 = null; return; } x0 = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => {
    if (x0 === null || !started) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  // jawaban Salma
  const WA = '6282253507804', compose = $('compose'), msg = $('msg'), note = $('note'), black = $('blackout');
  const picks = [...document.querySelectorAll('.reply button')];
  let choice = '';
  const texts = {
    no: 'Kamu nggak mau? Ceritain ke aku ya, apa yang kamu rasain. Aku mau denger semuanya.',
    fix: 'Kita perbaiki diri masing-masing dulu. Tulis apa yang mau kamu benerin dan apa harapan kamu buat kita.'
  };
  picks.forEach(b => b.addEventListener('click', () => {
    picks.forEach(x => x.classList.remove('pick'));
    b.classList.add('pick');
    const act = b.dataset.act;
    if (act === 'yes') { compose.hidden = true; answer.textContent = 'Makasih udah baca sampe habis, Sal.'; setTimeout(goDark, 1400); return; }
    choice = b.textContent;
    answer.textContent = texts[act];
    compose.hidden = false;
    note.textContent = 'Nanti WhatsApp kebuka, kamu tinggal tekan kirim.';
    msg.focus({ preventScroll: true });
    compose.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }));
  $('sendWa').addEventListener('click', () => {
    const t = msg.value.trim();
    if (!t) { note.textContent = 'Tulis dulu ya, baru dikirim.'; msg.focus(); return; }
    const full = 'Balasan dari Salma\nPilihan: ' + choice + '\n\n' + t;
    try { navigator.clipboard && navigator.clipboard.writeText(full); } catch (e) {}
    const url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(full);
    if (!window.open(url, '_blank')) location.href = url;
    note.textContent = 'Kalau WhatsApp nggak kebuka, teksnya udah disalin. Tinggal tempel ke chat.';
  });

  function goDark() {
    black.classList.add('on');
    const fade = setInterval(() => { song.volume = Math.max(0, song.volume - 0.045); }, 60);
    setTimeout(() => {
      clearInterval(fade);
      clearTimeout(timer);
      song.pause(); song.currentTime = 0; song.volume = 0.6;
      started = false; paused = false; pauseBtn.textContent = '❚❚'; i = 0;
      slides.forEach(sl => sl.classList.remove('on', 'off'));
      bar.style.width = '0';
      answer.textContent = ''; msg.value = ''; compose.hidden = true;
      picks.forEach(x => x.classList.remove('pick'));
      ctl.hidden = true; mus.hidden = true;
      box.classList.remove('open'); gift.classList.remove('out');
      document.body.classList.remove('started');
      setTimeout(() => black.classList.remove('on'), 900);
    }, 2200);
  }

  // lagu
  song.volume = 0.6;
  const sync = () => { mus.classList.toggle('playing', !song.paused); mus.textContent = song.paused ? '♪ lagu mati' : '♪ lagu'; };
  song.addEventListener('error', () => { mus.hidden = true; });
  song.addEventListener('play', sync); song.addEventListener('pause', sync);
  mus.addEventListener('click', e => {
    e.stopPropagation();
    if (song.paused) { wanted = true; song.play(); } else { wanted = false; song.pause(); }
  });

  // kado
  const box = $('box'), gift = $('gift');
  const colors = ['#ff5d73', '#ffd34d', '#5fcfb0', '#6aa8ff', '#ff9ad5', '#fff'];
  function confetti() {
    for (let k = 0; k < 70; k++) {
      const c = document.createElement('i');
      c.className = 'conf';
      c.style.left = (Math.random() * 100) + 'vw';
      c.style.background = colors[k % colors.length];
      c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      c.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
      c.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
      c.style.animationDelay = (Math.random() * .5) + 's';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  }
  box.addEventListener('click', () => {
    if (started || box.classList.contains('open')) return;
    box.classList.add('open');
    mus.hidden = false;
    song.play().catch(() => {});        // tekan kado = interaksi, jadi lagu boleh langsung bunyi
    confetti();
    setTimeout(() => {
      gift.classList.add('out');
      ctl.hidden = false;
      document.body.classList.add('started');
      started = true; show(0);
    }, 1500);
  });

  // hujan tipis
  const c = $('rain'), g = c.getContext('2d');
  let w, h, drops = [];
  function size() {
    const r = devicePixelRatio || 1;
    w = c.width = innerWidth * r; h = c.height = innerHeight * r;
    drops = Array.from({ length: Math.round(innerWidth / 9) }, () => mk(true));
  }
  function mk(rand) {
    const r = devicePixelRatio || 1;
    return { x: Math.random() * w, y: rand ? Math.random() * h : -20, l: (8 + Math.random() * 18) * r, v: (5 + Math.random() * 7) * r, a: .15 + Math.random() * .35 };
  }
  function tick() {
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1;
    for (const d of drops) {
      g.strokeStyle = 'rgba(170,190,215,' + d.a + ')';
      g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.l * .15, d.y + d.l); g.stroke();
      d.y += d.v; d.x -= d.v * .12;
      if (d.y > h) Object.assign(d, mk(false), { x: Math.random() * w });
    }
    requestAnimationFrame(tick);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { size(); addEventListener('resize', size); tick(); }
})();
