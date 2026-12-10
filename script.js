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
  const observerOptions = { root: null, rootMargin: '0px', threshold: 0.1 };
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
      if (scrollY > 10) startMusic();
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
  });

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
  // 音乐播放器与频谱 (优化版)
  // ==========================================
  const bgm = document.getElementById('bgm');
  const musicBtn = document.getElementById('music-btn');
  const nextBtn = document.getElementById('next-btn');
  const prevBtn = document.getElementById('prev-btn');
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

  function initAudioVisualizer() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(bgm);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      analyser.fftSize = 64; 
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      drawGradientVisualizer();
    }
    if (audioContext.state === 'suspended') audioContext.resume();
  }

  function drawGradientVisualizer() {
    requestAnimationFrame(drawGradientVisualizer);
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

  function updateUI(index) {
    const songName = sources[index].getAttribute('data-name') || `歌曲 ${index + 1}`;
    songTitle.textContent = "加载中..."; 
    songTitle.classList.remove('animate-title'); 
    void songTitle.offsetWidth; 
    songTitle.classList.add('animate-title');
    
    const onCanPlay = () => {
      songTitle.textContent = songName;
      bgm.removeEventListener('canplay', onCanPlay);
    };
    bgm.addEventListener('canplay', onCanPlay);
  }

  function preloadNextSong(index) {
    const nextIdx = (index + 1) % sources.length;
    const nextSrc = sources[nextIdx].getAttribute('src');
    const preloader = new Audio();
    preloader.src = nextSrc;
    preloader.preload = 'auto';
  }

  function playSong(index) {
    if (index < 0 || index >= sources.length) return;
    currentIndex = index;
    
    initAudioVisualizer();
    bgm.src = sources[currentIndex].getAttribute('src');
    updateUI(currentIndex);
    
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
        bgm.play().then(() => {
          iconPlay.style.display = 'none'; iconPause.style.display = 'block';
          musicBtn.classList.add('spinning');
        });
      }
    } else {
      bgm.pause();
      iconPlay.style.display = 'block'; iconPause.style.display = 'none';
      musicBtn.classList.remove('spinning');
    }
  });

  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); playSong((currentIndex + 1) % sources.length); });
  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); playSong((currentIndex - 1 + sources.length) % sources.length); });
  bgm.addEventListener('ended', () => { playSong((currentIndex + 1) % sources.length); });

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
    if (!gallery
