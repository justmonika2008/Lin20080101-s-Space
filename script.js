// ==========================================
// 第一部分：页面滚动渐入/过渡动画
// ==========================================
const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.1 // 露出 10% 就触发动画
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    } else {
      // 滚出视口时移除，以便下次滚回来重新播放动画
      entry.target.classList.remove('visible');
    }
  });
}, observerOptions);

document.querySelectorAll('.fade-in-element').forEach(el => {
  observer.observe(el);
});

// 首屏加载完毕立即显示第一页元素
window.addEventListener('load', () => {
  const firstPageElements = document.querySelectorAll('.page-1 .fade-in-element');
  firstPageElements.forEach(el => {
    el.classList.add('visible');
  });
});

// ==========================================
// 第二部分：音乐播放器逻辑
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

const sources = Array.from(bgm.querySelectorAll('source'));
let currentIndex = 0;

// 初始化歌单 UI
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

// 更新界面 UI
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

// 播放指定索引的歌曲
function playSong(index) {
  currentIndex = index;
  bgm.src = sources[currentIndex].getAttribute('src');
  bgm.play();
  
  updateUI();
  
  iconPlay.style.display = 'none';
  iconPause.style.display = 'block';
  musicBtn.classList.add('spinning');
}

// 播放/暂停按钮
musicBtn.addEventListener('click', () => {
  if (bgm.paused) {
    if (!bgm.src) {
      playSong(0);
    } else {
      bgm.play();
      iconPlay.style.display = 'none';
      iconPause.style.display = 'block';
      musicBtn.classList.add('spinning');
    }
  } else {
    bgm.pause();
    iconPlay.style.display = 'block';
    iconPause.style.display = 'none';
    musicBtn.classList.remove('spinning');
  }
});

// 下一首按钮
nextBtn.addEventListener('click', () => {
  let nextIndex = (currentIndex + 1) % sources.length;
  playSong(nextIndex);
});

// 歌曲自然播放结束
bgm.addEventListener('ended', () => {
  let nextIndex = (currentIndex + 1) % sources.length;
  playSong(nextIndex);
});

// 展开/收起歌单抽屉
toggleListBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  playlistDrawer.classList.toggle('open');
});

// 网页首次加载时，预设显示第一首歌的名字
if (sources.length > 0) {
  songTitle.textContent = sources[0].getAttribute('data-name') || "歌曲 1";
  document.querySelectorAll('.playlist-item')[0].classList.add('active');
}
