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
// 第二部分：音乐播放器核心逻辑（顺序播放）
// ==========================================
const bgm = document.getElementById('bgm');
const musicBtn = document.getElementById('music-btn');
const nextBtn = document.getElementById('next-btn');
const prevBtn = document.getElementById('prev-btn'); // 新增上一首按钮
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const songTitle = document.getElementById('song-title');

// 获取所有的 source 标签
const sources = Array.from(bgm.querySelectorAll('source'));
let currentIndex = 0;

// 更新界面 UI 和歌名动画
function updateUI() {
  const songName = sources[currentIndex].getAttribute('data-name') || `歌曲 ${currentIndex + 1}`;
  songTitle.textContent = songName;
  
  songTitle.classList.remove('animate-title');
  void songTitle.offsetWidth; 
  songTitle.classList.add('animate-title');
}

// 播放函数
function playSong(index) {
  if (index < 0 || index >= sources.length) return;
  currentIndex = index;
  bgm.src = sources[currentIndex].getAttribute('src');
  
  bgm.play().then(() => {
    updateUI();
    iconPlay.style.display = 'none';
    iconPause.style.display = 'block';
    musicBtn.classList.add('spinning');
  }).catch(error => {
    console.log("播放被拦截或出错:", error);
  });
}

// 序幕页自动播放逻辑
let hasStarted = false;

function startMusic() {
  if (hasStarted) return;
  hasStarted = true;
  bgm.src = sources[0].getAttribute('src');
  
  let playPromise = bgm.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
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
  const darkOverlay = document.getElementById('dark-overlay');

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

// 下一首
nextBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  let nextIndex = (currentIndex + 1) % sources.length; // 循环或顺序均可，这里保留循环
  playSong(nextIndex);
});

// 上一首（新增）
prevBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  let prevIndex = (currentIndex - 1 + sources.length) % sources.length;
  playSong(prevIndex);
});

// 歌曲自然结束（顺序播放，如果是最后一首则停止，或者循环，这里用循环，若需要顺序停止可改为 if(currentIndex < sources.length-1) playSong(currentIndex+1)）
bgm.addEventListener('ended', () => {
  if (currentIndex < sources.length - 1) {
    playSong(currentIndex + 1);
  } else {
    // 最后一首播放完，停止
    iconPlay.style.display = 'block';
    iconPause.style.display = 'none';
    musicBtn.classList.remove('spinning');
    // 可选：回到第一首准备
    currentIndex = 0;
    updateUI();
  }
});

// 初始状态设置
if (sources.length > 0) {
  songTitle.textContent = sources[0].getAttribute('data-name') || "歌曲 1";
}