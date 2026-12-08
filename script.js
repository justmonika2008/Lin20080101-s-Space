// ==========================================
// 第一部分：页面滚动渐入动画
// ==========================================
const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.1
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    } else {
      entry.target.classList.remove('visible');
    }
  });
}, observerOptions);

document.querySelectorAll('.fade-in-element').forEach(el => {
  observer.observe(el);
});

window.addEventListener('load', () => {
  const initialElements = document.querySelectorAll('.page-0 .fade-in-element, .page-1 .fade-in-element');
  initialElements.forEach(el => {
    el.classList.add('visible');
  });
});

// ==========================================
// 第二部分：音乐播放器核心逻辑
// ==========================================
const bgm = document.getElementById('bgm');
const musicBtn = document.getElementById('music-btn');
const nextBtn = document.getElementById('next-btn');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const songTitle = document.getElementById('song-title');
const playlistContainer = document.getElementById('playlist-container');
const toggleListBtn = document.getElementById('toggle-list-btn');
const playlistDrawer = document.querySelector('.playlist-drawer');
const darkOverlay = document.getElementById('dark-overlay');

const sources = Array.from(bgm.querySelectorAll('source'));
let currentIndex = 0;
let isPlaying = false;

// 生成歌单 UI
if (sources.length > 0) {
  sources.forEach((source, index) => {
    const songName = source.getAttribute('data-name') || `歌曲 ${index + 1}`;
    const item = document.createElement('div');
    item.className = 'playlist-item';
    item.textContent = songName;
    
    item.addEventListener('click', () => {
      playSong(index);
      if (window.innerWidth < 768) {
        playlistDrawer.classList.remove('open');
      }
    });
    
    playlistContainer.appendChild(item);
  });
}

function updateUI() {
  const songName = sources[currentIndex].getAttribute('data-name') || `歌曲 ${currentIndex + 1}`;
  songTitle.textContent = songName;
  
  songTitle.classList.remove('animate-title');
  void songTitle.offsetWidth; 
  songTitle.classList.add('animate-title');

  document.querySelectorAll('.playlist-item').forEach((item, idx) => {
    if (idx === currentIndex) item.classList.add('active');
    else item.classList.remove('active');
  });
}

// 播放指定歌曲
function playSong(index) {
  currentIndex = index;
  // 这里强制指定 src，绕过某些浏览器的 source 解析 bug
  bgm.src = sources[currentIndex].getAttribute('src');
  bgm.play().then(() => {
    isPlaying = true;
    updateUI();
    iconPlay.style.display = 'none';
    iconPause.style.display = 'block';
    musicBtn.classList.add('spinning');
  }).catch(error => {
    console.log("播放被拦截:", error);
  });
}

// ==========================================
// 第三部分：序幕页交互与自动播放（核心修复）
// ==========================================
let hasStarted = false;

// 强制启动第一首歌（处理自动播放限制）
function startMusic() {
  if (hasStarted) return;
  hasStarted = true;
  
  // 直接设置 src 并尝试播放
  bgm.src = sources[0].getAttribute('src');
  let playPromise = bgm.play();
  
  if (playPromise !== undefined) {
    playPromise.then(() => {
      isPlaying = true;
      updateUI();
      iconPlay.style.display = 'none';
      iconPause.style.display = 'block';
      musicBtn.classList.add('spinning');
    }).catch(error => {
      // 如果还是被拦截（极少数情况），重置状态让用户点击播放器按钮
      hasStarted = false;
      console.log("需要用户手动点击播放按钮");
    });
  }
}

// 1. 监听鼠标滚轮（针对电脑端）
window.addEventListener('wheel', () => {
  startMusic();
}, { once: true });

// 2. 监听触摸滑动（针对手机端）
window.addEventListener('touchmove', () => {
  startMusic();
}, { once: true });

// 3. 监听页面滚动处理毛玻璃和黑幕
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  const windowHeight = window.innerHeight;

  if (scrollY <= windowHeight) {
    const scrollProgress = scrollY / (windowHeight * 0.8); 
    
    // 变亮和变清晰
    darkOverlay.style.opacity = Math.max(0, 1 - scrollProgress);
    darkOverlay.style.backdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;
    darkOverlay.style.webkitBackdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;

    // 只要滑了 10px 就强行触发
    if (scrollY > 10) {
      startMusic();
    }
  }
});

// 4. 保底措施：点击网页任何地方也会触发
document.addEventListener('click', startMusic, { once: true });


// ==========================================
// 第四部分：播放器 UI 交互
// ==========================================
musicBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (bgm.paused) {
    if (!bgm.src) {
      startMusic();
    } else {
      bgm.play().then(() => {
        isPlaying = true;
        iconPlay.style.display = 'none';
        iconPause.style.display = 'block';
        musicBtn.classList.add('spinning');
      });
    }
  } else {
    bgm.pause();
    isPlaying = false;
    iconPlay.style.display = 'block';
    iconPause.style.display = 'none';
    musicBtn.classList.remove('spinning');
  }
});

nextBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  let nextIndex = (currentIndex + 1) % sources.length;
  playSong(nextIndex);
});

bgm.addEventListener('ended', () => {
  let nextIndex = (currentIndex + 1) % sources.length;
  playSong(nextIndex);
});

toggleListBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  playlistDrawer.classList.toggle('open');
});

// 初始化界面的歌名
if (sources.length > 0) {
  songTitle.textContent = sources[0].getAttribute('data-name') || "歌曲 1";
  document.querySelectorAll('.playlist-item')[0].classList.add('active');
}