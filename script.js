// 滚动动画观察器：当元素进入屏幕时，添加 visible 类
const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.2 // 元素露出 20% 时触发
};

const observer = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, observerOptions);

// 观察所有需要渐显的元素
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