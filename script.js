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

// 获取所有的 source 标签
const sources = Array.from(bgm.querySelectorAll('source'));
let currentIndex = 0;
let isPlaying = false;

// 1. 生成歌单 UI
if (sources.length > 0) {
  sources.forEach((source, index) => {
    const songName = source.getAttribute('data-name') || `歌曲 ${index + 1}`;
    const item = document.createElement('div');
    item.className = 'playlist-item';
    item.textContent = songName;
    
    // 【核心】点击列表切歌
    item.addEventListener('click', (e) => {
      e.stopPropagation(); // 阻止事件冒泡
      playSong(index);
      if (window.innerWidth < 768) {
        playlistDrawer.classList.remove('open');
      }
    });
    
    playlistContainer.appendChild(item);
  });
}

// 2. 更新界面 UI 和歌名动画
function updateUI() {
  const songName = sources[currentIndex].getAttribute('data-name') || `歌曲 ${currentIndex + 1}`;
  songTitle.textContent = songName;
  
  songTitle.classList.remove('animate-title');
  void songTitle.offsetWidth; 
  songTitle.classList.add('animate-title');

  // 高亮当前播放的歌曲
  document.querySelectorAll('.playlist-item').forEach((item, idx) => {
    if (idx === currentIndex) item.classList.add('active');
    else item.classList.remove('active');
  });
}

// 3. 核心播放函数
function playSong(index) {
  currentIndex = index;
  bgm.src = sources[currentIndex].getAttribute('src');
  
  // 尝试播放
  bgm.play().then(() => {
    isPlaying = true;
    updateUI();
    iconPlay.style.display = 'none';
    iconPause.style.display = 'block';
    musicBtn.classList.add('spinning');
  }).catch(error => {
    console.log("播放被拦截或出错:", error);
  });
}

// 4. 序幕页自动播放逻辑
let hasStarted = false;

function startMusic() {
  if (hasStarted) return;
  hasStarted = true;
  // 默认播放第一首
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
      hasStarted = false; // 失败则允许再次触发
    });
  }
}

// 滚轮/滑动触发
window.addEventListener('wheel', startMusic, { once: true });
window.addEventListener('touchmove', startMusic, { once: true });

// 滚动处理（变亮 + 触发音乐）
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  const windowHeight = window.innerHeight;

  if (scrollY <= windowHeight && darkOverlay) {
    const scrollProgress = scrollY / (windowHeight * 0.8); 
    darkOverlay.style.opacity = Math.max(0, 1 - scrollProgress);
    darkOverlay.style.backdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;
    darkOverlay.style.webkitBackdropFilter = `blur(${Math.max(0, 20 - scrollProgress * 20)}px)`;

    if (scrollY > 10) {
      startMusic();
    }
  }
});

// 点击屏幕触发
document.addEventListener('click', startMusic, { once: true });


// ==========================================
// 第三部分：按钮点击事件
// ==========================================

// 播放/暂停按钮
musicBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (bgm.paused) {
    if (!bgm.src) {
      playSong(0);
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

// 下一首按钮
nextBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  let nextIndex = (currentIndex + 1) % sources.length;
  playSong(nextIndex);
});

// 歌曲自然结束
bgm.addEventListener('ended', () => {
  let nextIndex = (currentIndex + 1) % sources.length;
  playSong(nextIndex);
});

// 展开/收起歌单抽屉
toggleListBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  playlistDrawer.classList.toggle('open');
});

// 初始状态设置
if (sources.length > 0) {
  songTitle.textContent = sources[0].getAttribute('data-name') || "歌曲 1";
  document.querySelectorAll('.playlist-item')[0].classList.add('active');
}