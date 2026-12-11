document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 基础变量与状态
  // ==========================================
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
  let particleAnimationId = null;
  let isParticlePaused = false;

  // 注入鼠标光晕
  const glowDiv = document.createElement('div');
  glowDiv.id = 'cursor-glow';
  document.body.appendChild(glowDiv);
  const glow = document.getElementById('cursor-glow');

  if (!isTouchDevice) {
    document.addEventListener('mousemove', (e) => {
      glow.style.left = e.clientX + 'px';
      glow.style.top = e.clientY + 'px';
    });
  }

  // 滚动渐入动画
  const observerOptions = { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.01 };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible');
      else entry.target.classList.remove('visible');
    });
  }, observerOptions);
  document.querySelectorAll('.fade-in-element').forEach(el => observer.observe(el));

  window.addEventListener('load', () => {
    document.querySelectorAll('.page-0 .fade-in-element, .page-1 .fade-in-element').forEach(el => el.classList.add('visible'));
  });

  // 打字机音效
  let typeAudioCtx;
  let audioUnlocked = false;
  function playTypeSound() {
    if (!typeAudioCtx) typeAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (typeAudioCtx.state === 'suspended') typeAudioCtx.resume();
    const osc = typeAudioCtx.createOscillator();
    const gain = typeAudioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(600 + Math.random() * 200, typeAudioCtx.currentTime);
    gain.gain.setValueAtTime(0.03, typeAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, typeAudioCtx.currentTime + 0.03);
    osc.connect(gain); gain.connect(typeAudioCtx.destination);
    osc.start(); osc.stop(typeAudioCtx.currentTime + 0.03);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  const welcomeH1 = document.querySelector('.welcome-text h1');
  if (welcomeH1) {
    const text = "Welcome To...";
    let index = 0;
    welcomeH1.id = "typewriter";
    welcomeH1.innerHTML = "";
    setTimeout(() => {
      function typeWithSound() {
        if (index < text.length) {
          welcomeH1.innerHTML += text.charAt(index);
          if (audioUnlocked) playTypeSound();
          index++;
          setTimeout(typeWithSound, 150);
        }
      }
      typeWithSound();
    }, 600);
  }

  // ==========================================
  // 滚动、视差、氛围灯、导航点、进度条
  // ==========================================
  const parallaxElements = document.querySelectorAll('.content-wrapper');
  const darkOverlay = document.getElementById('dark-overlay');
  const progressBar = document.getElementById('scroll-progress');
  const dots = document.querySelectorAll('.scroll-indicator .dot');
  const pages = document.querySelectorAll('.page');
  const backToTopBtn = document.getElementById('back-to-top');
  const ambientLight = document.getElementById('ambient-light');

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const windowHeight = window.innerHeight;

    // 视差
    parallaxElements.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < windowHeight && rect.bottom > 0) el.style.transform = `translateY(${scrollY * 0.05}px)`;
    });

    // 序幕页遮罩
    if (scrollY <= windowHeight && darkOverlay) {
      const scrollProgress = scrollY / (windowHeight * 0.8);
      darkOverlay.style.opacity = Math.max(0, 1 - scrollProgress);
      darkOverlay.style.backdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;
      darkOverlay.style.webkitBackdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;
    }

    // 顶部氛围灯
    if (ambientLight) {
      if (scrollY > windowHeight * 0.2) ambientLight.classList.add('show');
      else ambientLight.classList.remove('show');
    }

    // 进度条
    const docHeight = document.documentElement.scrollHeight - windowHeight;
    if (progressBar) progressBar.style.width = (scrollY / docHeight) * 100 + '%';

    // 返回顶部
    if (backToTopBtn) {
      if (scrollY > windowHeight * 0.8) backToTopBtn.classList.add('show');
      else backToTopBtn.classList.remove('show');
    }
  }, { passive: true });

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const targetId = dot.getAttribute('data-target');
      document.getElementById(targetId).scrollIntoView({ behavior: 'smooth' });
    });
  });

  const observerNav = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const index = Array.from(pages).indexOf(entry.target);
        dots.forEach(d => d.classList.remove('active'));
        if (dots[index]) dots[index].classList.add('active');
      }
    });
  }, { threshold: 0.5 });
  pages.forEach(page => observerNav.observe(page));

  if (backToTopBtn) backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ==========================================
  // 音乐播放器与频谱
  // ==========================================
  const bgm = document.getElementById('bgm');
  const musicBtn = document.getElementById('music-btn');
  const nextBtn = document.getElementById('next-btn');
  const prevBtn = document.getElementById('prev-btn');
  const volumeBtn = document.getElementById('volume-btn');
  const volumeSlider = document.getElementById('volume-slider');
  const volumeSliderContainer = document.getElementById('volume-slider-container');
  const progressContainer = document.getElementById('progress-container');
  const progressFill = document.getElementById('progress-fill');
  const iconPlay = document.getElementById('icon-play');
  const iconPause = document.getElementById('icon-pause');
  const songTitle = document.getElementById('song-title');
  const sources = Array.from(bgm.querySelectorAll('source'));
  let currentIndex = 0;

  let audioContext, analyser, dataArray;
  const canvas = document.createElement('canvas');
  canvas.id = 'audio-visualizer';
  canvas.width = 300; canvas.height = 30;
  document.getElementById('music-player').appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let visualizerAnimationId = null;

  function initAudioVisualizer() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(bgm);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      analyser.fftSize = 64;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioContext.state === 'suspended') audioContext.resume();
    if (!visualizerAnimationId) drawGradientVisualizer();
  }

  function drawGradientVisualizer() {
    visualizerAnimationId = requestAnimationFrame(drawGradientVisualizer);
    if (!analyser) return;
    analyser.getByteFrequencyData(dataArray);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const barWidth = (canvas.width / dataArray.length) * 2.5;
    let barHeight, x = 0;
    const gradient = ctx.createLinearGradient(0, canvas.height, canvas.width, canvas.height);
    gradient.addColorStop(0, '#ff7eb3'); gradient.addColorStop(0.5, '#ff758c'); gradient.addColorStop(1, '#8a2387');
    for (let i = 0; i < dataArray.length; i++) {
      barHeight = dataArray[i] / 1.5;
      ctx.fillStyle = gradient;
      ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
      x += barWidth + 1;
    }
  }

  function stopVisualizer() {
    if (visualizerAnimationId) {
      cancelAnimationFrame(visualizerAnimationId);
      visualizerAnimationId = null;
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function updateUI(index) {
    const songName = sources[index].getAttribute('data-name') || `歌曲 ${index + 1}`;
    songTitle.textContent = "加载中...";
    songTitle.classList.remove('animate-title');
    void songTitle.offsetWidth;
    songTitle.classList.add('animate-title');

    let canPlayFired = false;
    const onCanPlay = () => {
      if (canPlayFired) return;
      canPlayFired = true;
      songTitle.textContent = songName;
      bgm.removeEventListener('canplay', onCanPlay);
    };
    bgm.addEventListener('canplay', onCanPlay);
    // 3 秒超时 fallback，防止网络慢时一直“加载中”
    setTimeout(() => {
      if (!canPlayFired) {
        songTitle.textContent = songName;
        bgm.removeEventListener('canplay', onCanPlay);
      }
    }, 3000);
  }

  // 预加载缓存
  const preloadCache = new Map();
  function preloadNextSong(index) {
    const nextIdx = (index + 1) % sources.length;
    const nextSrc = sources[nextIdx].getAttribute('src');
    if (!preloadCache.has(nextSrc)) {
      const preloader = new Audio();
      preloader.src = nextSrc;
      preloader.preload = 'auto';
      preloadCache.set(nextSrc, preloader);
    }
  }

  // 淡入淡出
  let fadeInterval = null;
  function fadeIn(duration = 300) {
    const targetVolume = parseFloat(volumeSlider.value);
    bgm.volume = 0;
    clearInterval(fadeInterval);
    const steps = 15;
    const stepTime = duration / steps;
    let step = 0;
    fadeInterval = setInterval(() => {
      step++;
      bgm.volume = Math.min(targetVolume, (step / steps) * targetVolume);
      if (step >= steps) clearInterval(fadeInterval);
    }, stepTime);
  }
  function fadeOut(duration = 200) {
    const startVolume = bgm.volume;
    clearInterval(fadeInterval);
    const steps = 10;
    const stepTime = duration / steps;
    let step = 0;
    fadeInterval = setInterval(() => {
      step++;
      bgm.volume = Math.max(0, startVolume * (1 - step / steps));
      if (step >= steps) clearInterval(fadeInterval);
    }, stepTime);
  }

  function playSong(index) {
    if (index < 0 || index >= sources.length) return;
    currentIndex = index;

    initAudioVisualizer();
    bgm.src = sources[currentIndex].getAttribute('src');
    updateUI(currentIndex);

    fadeIn();
    bgm.play().then(() => {
      iconPlay.style.display = 'none';
      iconPause.style.display = 'block';
      musicBtn.classList.add('spinning');
      preloadNextSong(currentIndex);
    }).catch(error => {
      console.log("播放被拦截或出错:", error);
      songTitle.textContent = sources[currentIndex].getAttribute('data-name') || "播放失败";
    });
  }

  let hasStarted = false;
  function startMusic() {
    if (hasStarted) return;
    hasStarted = true;
    playSong(0);
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    if (!typeAudioCtx) typeAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (typeAudioCtx.state === 'suspended') typeAudioCtx.resume().then(() => { audioUnlocked = true; });
    else { audioUnlocked = true; }
    startMusic();
  }
  document.addEventListener('click', unlockAudio, { once: true });
  window.addEventListener('wheel', unlockAudio, { once: true });
  window.addEventListener('touchmove', unlockAudio, { once: true });

  musicBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgm.paused) {
      initAudioVisualizer();
      if (!bgm.src) playSong(0);
      else {
        fadeIn();
        bgm.play().then(() => {
          iconPlay.style.display = 'none'; iconPause.style.display = 'block';
          musicBtn.classList.add('spinning');
        });
      }
    } else {
      fadeOut();
      setTimeout(() => {
        bgm.pause();
        stopVisualizer();
      }, 200);
      iconPlay.style.display = 'block'; iconPause.style.display = 'none';
      musicBtn.classList.remove('spinning');
    }
  });

  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); playSong((currentIndex + 1) % sources.length); });
  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); playSong((currentIndex - 1 + sources.length) % sources.length); });
  bgm.addEventListener('ended', () => { playSong((currentIndex + 1) % sources.length); });

  // 进度条更新
  bgm.addEventListener('timeupdate', () => {
    if (!bgm.duration) return;
    const percent = (bgm.currentTime / bgm.duration) * 100;
    progressFill.style.width = percent + '%';
  });

  // 点击/拖动进度条跳转
  progressContainer.addEventListener('click', (e) => {
    const rect = progressContainer.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    if (bgm.duration) bgm.currentTime = percent * bgm.duration;
  });

  // 音量滑块
  volumeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    volumeSliderContainer.classList.toggle('show');
  });
  volumeSlider.addEventListener('input', () => {
    bgm.volume = parseFloat(volumeSlider.value);
  });

  if (sources.length > 0) {
    songTitle.textContent = sources[0].getAttribute('data-name') || "准备就绪";
  }

  // ==========================================
  // 图片 Lightbox 放大预览 & 照片墙逻辑
  // ==========================================
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = lightbox.querySelector('.lightbox-img');

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.lightbox-trigger');
    if (trigger) {
      e.stopPropagation();
      let imgSrc = '';
      if (trigger.tagName === 'IMG') {
        imgSrc = trigger.src;
      } else {
        const img = trigger.querySelector('img');
        if (img) imgSrc = img.src;
      }
      if (imgSrc) {
        lightboxImg.src = imgSrc;
        lightbox.classList.add('show');
        document.body.style.overflow = 'hidden';
      }
    }
  });

  function closeLightbox() {
    lightbox.classList.remove('show');
    setTimeout(() => { lightboxImg.src = ''; }, 300);
    const galleryModal = document.getElementById('gallery-modal');
    if (!galleryModal.classList.contains('show')) {
      document.body.style.overflow = '';
    }
  }

  lightbox.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('show')) closeLightbox();
  });

  const galleryModal = document.getElementById('gallery-modal');
  const openGalleryBtn = document.getElementById('open-gallery');
  const closeGalleryBtn = document.getElementById('close-gallery');

  if (openGalleryBtn) {
    openGalleryBtn.addEventListener('click', () => {
      galleryModal.classList.add('show');
      document.body.style.overflow = 'hidden';
    });
  }

  function closeGallery() {
    galleryModal.classList.remove('show');
    if (!lightbox.classList.contains('show')) {
      document.body.style.overflow = '';
    }
  }

  if (closeGalleryBtn) closeGalleryBtn.addEventListener('click', closeGallery);

  // ==========================================
  // 点击爆炸粒子
  // ==========================================
  document.addEventListener('click', function(e) {
    if (e.target.closest('#lightbox') || e.target.closest('#gallery-modal')) return;

    const particleCount = 12;
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.className = 'click-particle';
      document.body.appendChild(particle);
      particle.style.left = e.clientX + 'px'; particle.style.top = e.clientY + 'px';
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 60 + 20;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      particle.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
      ], { duration: 600 + Math.random() * 400, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' }).onfinish = () => particle.remove();
    }
  });

  // ==========================================
  // 3D 倾斜（仅限非触摸屏，并跳过 VRChat 页面）
  // ==========================================
  if (!isTouchDevice) {
    const tiltElements = document.querySelectorAll('.glass-panel:not(#music-player):not(#back-to-top), .file-card');
    tiltElements.forEach(el => {
      if (el.closest('#page-4') || el.closest('#page-5')) return;
      el.style.transformStyle = 'preserve-3d';
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left; const y = e.clientY - rect.top;
        const centerX = rect.width / 2; const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -5;
        const rotateY = ((x - centerX) / centerX) * 5;
        el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
        el.style.transition = 'transform 0.5s ease';
      });
      el.addEventListener('mouseenter', () => { el.style.transition = 'none'; });
    });
  }

  // ==========================================
  // Hover 音效（事件委托）
  // ==========================================
  let hoverAudioCtx;
  let lastHoverTime = 0;
  function playHoverSound() {
    const now = Date.now();
    if (now - lastHoverTime < 100) return;
    lastHoverTime = now;
    if (!hoverAudioCtx) hoverAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (hoverAudioCtx.state === 'suspended') hoverAudioCtx.resume();
    const oscillator = hoverAudioCtx.createOscillator();
    const gainNode = hoverAudioCtx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(1200, hoverAudioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800, hoverAudioCtx.currentTime + 0.05);
    gainNode.gain.setValueAtTime(0.05, hoverAudioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, hoverAudioCtx.currentTime + 0.05);
    oscillator.connect(gainNode); gainNode.connect(hoverAudioCtx.destination);
    oscillator.start(); oscillator.stop(hoverAudioCtx.currentTime + 0.05);
    oscillator.onended = () => { oscillator.disconnect(); gainNode.disconnect(); };
  }
  const hoverSelector = 'a, button, .file-card, .social-circle, .circle-icon, .hover-scale, .hover-slide, .vr-card, .music-link-card';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverSelector)) playHoverSound();
  }, { passive: true });

  // ==========================================
  // 骨架屏
  // ==========================================
  document.querySelectorAll('.page-0, .page-1, .page-2, .page-3, .page-4, .page-5').forEach(page => {
    const skeleton = document.createElement('div');
    skeleton.className = 'bg-skeleton';
    page.appendChild(skeleton);
    const bgImage = window.getComputedStyle(page).backgroundImage;
    const urlMatch = bgImage.match(/url\(["']?([^"']+)["']?\)/);
    if (urlMatch && urlMatch[1]) {
      const img = new Image();
      img.src = urlMatch[1];
      img.onload = () => { skeleton.style.opacity = '0'; setTimeout(() => skeleton.remove(), 800); };
      img.onerror = () => { skeleton.style.animation = 'none'; skeleton.style.background = '#1a1a1a'; };
    } else skeleton.remove();
  });

  // ==========================================
  // 动态星空粒子（按需暂停）
  // ==========================================
  const canvasParticle = document.getElementById('particle-canvas');
  if (canvasParticle) {
    const pCtx = canvasParticle.getContext('2d');
    let width, height, particles = [];

    function resizeCanvas() {
      width = canvasParticle.width = window.innerWidth;
      height = canvasParticle.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    class Particle {
      constructor() {
        this.x = Math.random() * width; this.y = Math.random() * height;
        this.radius = Math.random() * 1.5 + 0.5;
        this.vx = (Math.random() - 0.5) * 0.5; this.vy = (Math.random() - 0.5) * 0.5;
        this.alpha = Math.random() * 0.5 + 0.1;
      }
      update() {
        this.x += this.vx; this.y += this.vy;
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }
      draw() {
        pCtx.beginPath();
        pCtx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        pCtx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
        pCtx.fill();
      }
    }
    for (let i = 0; i < 80; i++) particles.push(new Particle());

    function animateParticles() {
      if (isParticlePaused) return;
      pCtx.clearRect(0, 0, width, height);
      particles.forEach(p => { p.update(); p.draw(); });
      particles.forEach((p1, i) => {
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x; const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            pCtx.beginPath();
            pCtx.strokeStyle = `rgba(255, 255, 255, ${0.1 * (1 - dist / 100)})`;
            pCtx.lineWidth = 0.5;
            pCtx.moveTo(p1.x, p1.y); pCtx.lineTo(p2.x, p2.y);
            pCtx.stroke();
          }
        }
      });
      particleAnimationId = requestAnimationFrame(animateParticles);
    }
    animateParticles();

    const pauseTarget1 = document.getElementById('page-3');
    const pauseTarget2 = document.getElementById('page-4');
    const pauseTarget3 = document.getElementById('page-5');
    const particleObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          isParticlePaused = true;
          cancelAnimationFrame(particleAnimationId);
        } else {
          const r3 = document.getElementById('page-3').getBoundingClientRect();
          const r4 = document.getElementById('page-4').getBoundingClientRect();
          const r5 = document.getElementById('page-5').getBoundingClientRect();
          const inView3 = r3.top < window.innerHeight && r3.bottom > 0;
          const inView4 = r4.top < window.innerHeight && r4.bottom > 0;
          const inView5 = r5.top < window.innerHeight && r5.bottom > 0;
          if (!inView3 && !inView4 && !inView5 && isParticlePaused) {
            isParticlePaused = false;
            animateParticles();
          }
        }
      });
    }, { threshold: 0.1 });
    if (pauseTarget1) particleObserver.observe(pauseTarget1);
    if (pauseTarget2) particleObserver.observe(pauseTarget2);
    if (pauseTarget3) particleObserver.observe(pauseTarget3);
  }

  // ==========================================
  // 快捷键 & 音量反馈 UI
  // ==========================================
  const volumeIndicator = document.createElement('div');
  volumeIndicator.id = 'volume-indicator';
  volumeIndicator.innerHTML = `
    <div class="volume-bar-container"><div id="volume-bar-fill"></div></div>
    <div id="volume-text">100%</div>
  `;
  document.body.appendChild(volumeIndicator);

  let volumeTimer;
  function showVolume() {
    const fill = document.getElementById('volume-bar-fill');
    const text = document.getElementById('volume-text');
    const volPercent = Math.round(bgm.volume * 100);
    fill.style.width = volPercent + '%';
    text.textContent = volPercent + '%';
    volumeIndicator.classList.add('show');
    clearTimeout(volumeTimer);
    volumeTimer = setTimeout(() => volumeIndicator.classList.remove('show'), 1500);
    // 同步音量滑块
    volumeSlider.value = bgm.volume;
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    switch(e.code) {
      case 'Space': e.preventDefault(); musicBtn.click(); break;
      case 'ArrowRight': e.preventDefault(); if (nextBtn) nextBtn.click(); break;
      case 'ArrowLeft': e.preventDefault(); if (prevBtn) prevBtn.click(); break;
      case 'ArrowUp': e.preventDefault(); if (bgm.volume < 1) { bgm.volume = Math.min(1, bgm.volume + 0.1); showVolume(); } break;
      case 'ArrowDown': e.preventDefault(); if (bgm.volume > 0) { bgm.volume = Math.max(0, bgm.volume - 0.1); showVolume(); } break;
    }
  });

  // ==========================================
  // 邮箱复制 & 离线支持
  // ==========================================
  const toast = document.getElementById('toast');
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
  }
  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const email = link.getAttribute('href').replace('mailto:', '');
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(() => showToast(`已复制: ${email}`)).catch(() => fallbackCopyTextToClipboard(email));
      } else { fallbackCopyTextToClipboard(email); }
    });
  });
  function fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement("textarea");
    textArea.value = text; textArea.style.position = "fixed";
    document.body.appendChild(textArea); textArea.focus(); textArea.select();
    try { document.execCommand('copy'); showToast(`已复制: ${text}`); }
    catch (err) { showToast('复制失败，请手动选择'); }
    document.body.removeChild(textArea);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW 注册失败', err)));
  }
  const offlineIndicator = document.createElement('div');
  offlineIndicator.id = 'offline-indicator';
  offlineIndicator.innerHTML = '⚠️ 您已离线，正在使用缓存模式';
  document.body.appendChild(offlineIndicator);
  window.addEventListener('online', () => { offlineIndicator.classList.remove('show'); showToast('网络已恢复'); });
  window.addEventListener('offline', () => { offlineIndicator.classList.add('show'); });

  // ==========================================
  // 可见性 API：后台暂停动画
  // ==========================================
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      isParticlePaused = true;
      cancelAnimationFrame(particleAnimationId);
      // 暂停频谱
      stopVisualizer();
    } else {
      const r3 = document.getElementById('page-3').getBoundingClientRect();
      const r4 = document.getElementById('page-4').getBoundingClientRect();
      const r5 = document.getElementById('page-5').getBoundingClientRect();
      const inView3 = r3.top < window.innerHeight && r3.bottom > 0;
      const inView4 = r4.top < window.innerHeight && r4.bottom > 0;
      const inView5 = r5.top < window.innerHeight && r5.bottom > 0;
      if (!inView3 && !inView4 && !inView5) {
        isParticlePaused = false;
        if (typeof animateParticles === 'function') animateParticles();
      }
      // 恢复频谱（如果正在播放）
      if (!bgm.paused && audioContext) {
        initAudioVisualizer();
      }
    }
  });

});
