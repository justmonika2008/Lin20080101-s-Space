// ==========================================
// sw.js - Service Worker 离线缓存脚本 (终极版)
// ==========================================

// 1. 每次你修改了网页内容，请务必修改这里的版本号（比如 v2, v3...）
// 这会让浏览器知道需要清理旧缓存并下载新的代码
const CACHE_NAME = 'lin-space-v3';

// 2. 需要缓存的核心静态资源列表
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './bg0.jpg',
  './bg1.jpg',
  './bg2.jpg',
  './bg3.jpg',
  './bg4.jpg', // 新增了 VRChat 的背景图
  './avatar.png',
  './icon-folder.png',
  './icon-game.png',
  './icon-vr.png',
  './icon-win.png',
  './icon-tool.png',
  './gallery-cover.jpg' // 新增的照片墙封面
];

// ==========================================
// 阶段一：安装 (Install)
// ==========================================
self.addEventListener('install', (event) => {
  console.log('[Service Worker] 正在安装并预缓存新版核心文件...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      // 强制让新的 Service Worker 立即接管，不用等旧页面关闭
      return self.skipWaiting();
    })
  );
});

// ==========================================
// 阶段二：激活 (Activate)
// ==========================================
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] 正在激活并清理旧缓存...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // 如果发现不是当前版本的缓存，直接删除
          if (cacheName !== CACHE_NAME) {
            console.log('[Service Worker] 已清理旧缓存:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // 立即控制所有打开的页面，让页面无需刷新即可使用新版缓存
      return self.clients.claim();
    })
  );
});

// ==========================================
// 阶段三：拦截网络请求 (Fetch)
// 策略：Cache First (缓存优先)，网络作为后备
// ==========================================
self.addEventListener('fetch', (event) => {
  // 只处理 GET 请求
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // 如果缓存里有匹配的资源，直接返回缓存内容
      if (cachedResponse) {
        return cachedResponse;
      }

      // 如果缓存中没有，则发起网络请求
      return fetch(event.request).then((networkResponse) => {
        // 检查请求是否成功，且只缓存同源（本站）的资源
        if (
          networkResponse && 
          networkResponse.status === 200 && 
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        console.log('[Service Worker] 请求失败，且无缓存匹配:', event.request.url);
      });
    })
  );
});
