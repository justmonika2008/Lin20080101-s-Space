document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 第一部分：基础特效与动态注入
  // ==========================================
  
  // 1. 注入鼠标光晕元素
  const glowDiv = document.createElement('div');
  glowDiv.id = 'cursor-glow';
  document.body.appendChild(glowDiv);
  const glow = document.getElementById('cursor-glow');
  document.addEventListener('mousemove', (e) => {
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
  });

  // 2. 滚动渐入动画 (IntersectionObserver)
  const observerOptions = { root: null, rootMargin: '0px', threshold: 0.1 };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      } else {
        entry.target.classList.remove('visible');
      }
    });
  }, observerOptions);
  document.querySelectorAll('.fade-in-element').forEach(el => observer.observe(el));
  
  window.addEventListener('load', () => {
    const initialElements = document.querySelectorAll('.page-0 .fade-in-element, .page-1 .fade-in-element');
    initialElements.forEach(el => el.classList.add('visible'));
  });

  // 3. 动态打字机效果 (含音效)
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
  // 第二部分：滚动相关（视差、遮罩、进度条、导航点）
  // ==========================================
  
  const parallaxElements = document.querySelectorAll('.content-wrapper');
  const darkOverlay = document.getElementById('dark-overlay');
  const progressBar = document.getElementById('scroll-progress');
  const dots = document.querySelectorAll('.scroll-indicator .dot');
  const pages = document.querySelectorAll('.page');
  const backToTopBtn = document.getElementById('back-to-top');

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const windowHeight = window.innerHeight;

    // A. 视差效果
    parallaxElements.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < windowHeight && rect.bottom > 0) {
        el.style.transform = `translateY(${scrollY * 0.05}px)`;
      }
    });

    // B. 序幕页解锁遮罩
    if (scrollY <= windowHeight && darkOverlay) {
      const scrollProgress = scrollY / (windowHeight * 0.8);
      darkOverlay.style.opacity = Math.max(0, 1 - scrollProgress);
      darkOverlay.style.backdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;
      darkOverlay.style.webkitBackdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;
      if (scrollY > 10) startMusic();
    }

    // C. 顶部微光进度条
    const docHeight = document.documentElement.scrollHeight - windowHeight;
    const scrollPercent = (scrollY / docHeight) * 100;
    if (progressBar) progressBar.style.width = scrollPercent + '%';

    // D. 返回顶部按钮显隐
    if (backToTopBtn) {
      if (scrollY > windowHeight * 0.8) {
        backToTopBtn.classList.add('show');
      } else {
        backToTopBtn.classList.remove('show');
      }
    }
  });

  // 点击导航点平滑滚动
  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const targetId = dot.getAttribute('data-target');
      document.getElementById(targetId).scrollIntoView({ behavior: 'smooth' });
    });
  });

  // 监听滚动高亮导航点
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

  // 返回顶部点击
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ==========================================
  // 第三部分：音乐播放器核心逻辑与频谱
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

  // 初始化频谱画布
  let audioContext, analyser, dataArray;
  const canvas = document.createElement('canvas');
  canvas.id = 'audio-visualizer';
  canvas.width = 300;
  canvas.height = 30;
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

  // 绘制赛博朋克渐变频谱
  function drawGradientVisualizer() {
    requestAnimationFrame(drawGradientVisualizer);
    if (!analyser) return;
    analyser.getByteFrequencyData(dataArray);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const barWidth = (canvas.width / dataArray.length) * 2.5;
    let barHeight;
    let x = 0;

    const gradient = ctx.createLinearGradient(0, canvas.height, canvas.width, canvas.height);
    gradient.addColorStop(0, '#ff7eb3'); 
    gradient.addColorStop(0.5, '#ff758c'); 
    gradient.addColorStop(1, '#8a2387'); 
    
    for (let i = 0; i < dataArray.length; i++) {
      barHeight = dataArray[i] / 1.5; 
      ctx.fillStyle = gradient; 
      ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
      x += barWidth + 1;
    }
  }

  function updateUI() {
    const songName = sources[currentIndex].getAttribute('data-name') || `歌曲 ${currentIndex + 1}`;
    songTitle.textContent = songName;
    songTitle.classList.remove('animate-title');
    void songTitle.offsetWidth; 
    songTitle.classList.add('animate-title');
  }

  function playSong(index) {
    if (index < 0 || index >= sources.length) return;
    currentIndex = index;
    bgm.src = sources[currentIndex].getAttribute('src');
    initAudioVisualizer();
    bgm.play().then(() => {
      updateUI();
      iconPlay.style.display = 'none';
      iconPause.style.display = 'block';
      musicBtn.classList.add('spinning');
    }).catch(error => console.log("播放被拦截:", error));
  }

  let hasStarted = false;
  function startMusic() {
    if (hasStarted) return;
    hasStarted = true;
    bgm.src = sources[0].getAttribute('src');
    initAudioVisualizer();
    let playPromise = bgm.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        updateUI();
        iconPlay.style.display = 'none';
        iconPause.style.display = 'block';
        musicBtn.classList.add('spinning');
      }).catch(() => { hasStarted = false; });
    }
  }

  // 首次交互解锁音频
  function unlockAudio() {
    if (audioUnlocked) return;
    if (!typeAudioCtx) typeAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (typeAudioCtx.state === 'suspended') {
      typeAudioCtx.resume().then(() => { audioUnlocked = true; });
    } else { audioUnlocked = true; }
    startMusic();
  }
  document.addEventListener('click', unlockAudio, { once: true });
  window.addEventListener('wheel', unlockAudio, { once: true });
  window.addEventListener('touchmove', unlockAudio, { once: true });

  // 按钮事件
  musicBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgm.paused) {
      initAudioVisualizer();
      if (!bgm.src) { playSong(0); } 
      else {
        bgm.play().then(() => {
          iconPlay.style.display = 'none';
          iconPause.style.display = 'block';
          musicBtn.classList.add('spinning');
        });
      }
    } else {
      bgm.pause();
      iconPlay.style.display = 'block';
      iconPause.style.display = 'none';
      musicBtn.classList.remove('spinning');
    }
  });

  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); playSong((currentIndex + 1) % sources.length); });
  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); playSong((currentIndex - 1 + sources.length) % sources.length); });

  bgm.addEventListener('ended', () => {
    if (currentIndex < sources.length - 1) playSong(currentIndex + 1);
    else {
      iconPlay.style.display = 'block';
      iconPause.style.display = 'none';
      musicBtn.classList.remove('spinning');
      currentIndex = 0;
      updateUI();
    }
  });

  // ==========================================
  // 第四部分：其他扩展功能
  // ==========================================

  // 1. 点击爆炸粒子
  document.addEventListener('click', function(e) {
    const particleCount = 12;
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.className = 'click-particle';
      document.body.appendChild(particle);
      particle.style.left = e.clientX + 'px';
      particle.style.top = e.clientY + 'px';
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 60 + 20;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      particle.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
      ], {
        duration: 600 + Math.random() * 400,
        easing: 'cubic-bezier(0.25, 1, 0.5, 1)'
      }).onfinish = () => particle.remove();
    }
  });

  // 2. 3D 倾斜 (排除导航点、按钮和播放器)
  const tiltElements = document.querySelectorAll('.glass-panel:not(#music-player):not(#back-to-top), .file-card');
  tiltElements.forEach(el => {
    el.style.transformStyle = 'preserve-3d';
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left; 
      const y = e.clientY - rect.top;  
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -5; // 角度减小，防止晃动太晕
      const rotateY = ((x - centerX) / centerX) * 5;  
      el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
      el.style.transition = 'transform 0.5s ease';
    });
    el.addEventListener('mouseenter', () => { el.style.transition = 'none'; });
  });

  // 3. 全局 Hover 音效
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
  }
  const hoverTargets = document.querySelectorAll('a, button, .file-card, .social-circle, .circle-icon, .hover-scale, .hover-slide');
  hoverTargets.forEach(target => target.addEventListener('mouseenter', playHoverSound));

  // 4. 图片懒加载与骨架屏
  const bgPages = document.querySelectorAll('.page-0, .page-1, .page-2, .page-3');
  bgPages.forEach(page => {
    const skeleton = document.createElement('div');
    skeleton.className = 'bg-skeleton';
    page.appendChild(skeleton);
    const bgImage = window.getComputedStyle(page).backgroundImage;
    const urlMatch = bgImage.match(/url\(["']?([^"']+)["']?\)/);
    if (urlMatch && urlMatch[1]) {
      const img = new Image();
      img.src = urlMatch[1];
      img.onload = () => {
        skeleton.style.opacity = '0'; 
        setTimeout(() => skeleton.remove(), 800);
      };
      img.onerror = () => { skeleton.style.animation = 'none'; skeleton.style.background = '#1a1a1a'; };
    } else { skeleton.remove(); }
  });

  // 5. 动态星空粒子特效
  const canvasParticle = document.getElementById('particle-canvas');
  if (canvasParticle) {
    const pCtx = canvasParticle.getContext('2d');
    let width, height;
    let particles = [];
    function resizeCanvas() {
      width = canvasParticle.width = window.innerWidth;
      height = canvasParticle.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    class Particle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.radius = Math.random() * 1.5 + 0.5;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = (Math.random() - 0.5) * 0.5;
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
      requestAnimationFrame(animateParticles);
    }
    animateParticles();
  }

  // 6. 快捷键控制播放器
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    switch(e.code) {
      case 'Space': e.preventDefault(); musicBtn.click(); break;
      case 'ArrowRight': e.preventDefault(); if (nextBtn) nextBtn.click(); break;
      case 'ArrowLeft': e.preventDefault(); if (prevBtn) prevBtn.click(); break;
      case 'ArrowUp': e.preventDefault(); if (bgm.volume < 1) bgm.volume = Math.min(1, bgm.volume + 0.1); break;
      case 'ArrowDown': e.preventDefault(); if (bgm.volume > 0) bgm.volume = Math.max(0, bgm.volume - 0.1); break;
    }
  });

  // 7. 邮箱复制交互
  const toast = document.getElementById('toast');
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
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

  // 8. 离线支持 (Service Worker)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW 注册失败', err));
    });
  }
  const offlineIndicator = document.createElement('div');
  offlineIndicator.id = 'offline-indicator';
  offlineIndicator.innerHTML = '⚠️ 您已离线，正在使用缓存模式';
  document.body.appendChild(offlineIndicator);
  window.addEventListener('online', () => { offlineIndicator.classList.remove('show'); showToast('网络已恢复'); });
  window.addEventListener('offline', () => { offlineIndicator.classList.add('show'); });

});
