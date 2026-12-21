const root = document.querySelector('#app');

if (!root) {
  throw new Error('找不到应用挂载点 #app');
}

function createElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

const MIN_BUFFER_SECONDS = 5;

const shell = createElement('div', 'app-shell');
shell.dataset.screen = 'start';

const startScreen = createElement('section', 'start-screen');
startScreen.id = 'start-screen';

const startContent = createElement('div', 'start-content');
const startButton = createElement('button', 'button primary start-button', '开始游戏');
startButton.type = 'button';
startButton.id = 'start-button';
startButton.dataset.action = 'start';
startContent.append(startButton);
startScreen.append(startContent);

const bgmVideo = document.createElement('video');
bgmVideo.className = 'bgm-video';
bgmVideo.poster = './src/assets/background.webp';
bgmVideo.preload = 'auto';
bgmVideo.loop = true;
// 移动端（iOS Safari / 微信等）必须内联播放，避免点击后弹出原生全屏播放器
bgmVideo.playsInline = true;
bgmVideo.setAttribute('playsinline', '');
bgmVideo.setAttribute('webkit-playsinline', '');
bgmVideo.setAttribute('x5-playsinline', '');

const videoScreen = createElement('main', 'video-screen');
videoScreen.id = 'video-screen';
videoScreen.hidden = true;
videoScreen.append(bgmVideo);

const loadingScreen = createElement('div', 'loading-screen');
loadingScreen.id = 'loading-screen';
loadingScreen.hidden = true;
const loadingSpinner = createElement('div', 'loading-spinner');
loadingSpinner.setAttribute('aria-hidden', 'true');
const loadingText = createElement('p', 'loading-text');
loadingText.setAttribute('role', 'status');
const loadingDots = createElement('span', 'loading-dots', '.');
loadingText.append('加载中', loadingDots);
loadingScreen.append(loadingSpinner, loadingText);

shell.append(startScreen, videoScreen, loadingScreen);
root.append(shell);

// 国内访问 GitHub Pages 较慢：打开页面即开始加载；优先走 CDN / 镜像，失败时自动回退到本地文件
const videoSources = [
  'https://cdn.jsdelivr.net/gh/Cifer2544/trick@main/src/assets/bgm.mp4',
  'https://gh-proxy.com/https://raw.githubusercontent.com/Cifer2544/trick/main/src/assets/bgm.mp4',
  'https://fastly.jsdelivr.net/gh/Cifer2544/trick@main/src/assets/bgm.mp4',
  './src/assets/bgm.mp4',
];
let sourceIndex = 0;
let started = false;
let videoRevealed = false;
let dotsTimer = null;
let bufferTimer = null;

/** 横屏视频在手机竖屏下旋转 90° 铺满屏幕；竖屏视频保持正常方向。 */
function syncVideoOrientation() {
  if (bgmVideo.videoWidth && bgmVideo.videoHeight) {
    videoScreen.classList.toggle('is-landscape', bgmVideo.videoWidth > bgmVideo.videoHeight);
  }
}

bgmVideo.addEventListener('loadedmetadata', syncVideoOrientation);
if (bgmVideo.readyState >= 1) {
  syncVideoOrientation();
}

/** 切换视频源；已点击过开始则重新进入加载状态。 */
function loadVideoSource(index) {
  sourceIndex = index;
  bgmVideo.src = videoSources[index];
  bgmVideo.load();
  if (started) {
    startLoadingVideo();
  }
}

bgmVideo.addEventListener('error', () => {
  if (sourceIndex < videoSources.length - 1) {
    loadVideoSource(sourceIndex + 1);
  }
});

/** 加载中三个点按 1 → 2 → 3 → 1 循环出现。 */
function startDotsAnimation() {
  stopDotsAnimation();
  let dotCount = 1;
  loadingDots.textContent = '.';
  dotsTimer = window.setInterval(() => {
    dotCount = (dotCount % 3) + 1;
    loadingDots.textContent = '.'.repeat(dotCount);
  }, 350);
}

function stopDotsAnimation() {
  if (dotsTimer !== null) {
    window.clearInterval(dotsTimer);
    dotsTimer = null;
  }
}

function stopBufferCheck() {
  if (bufferTimer !== null) {
    window.clearInterval(bufferTimer);
    bufferTimer = null;
  }
}

function showLoading() {
  loadingScreen.hidden = false;
  startDotsAnimation();
}

function hideLoading() {
  loadingScreen.hidden = true;
  stopDotsAnimation();
}

/** 视频开头是否已缓冲够稳定播放 5 秒。 */
function hasStableBuffer() {
  if (bgmVideo.readyState < 3) {
    return false;
  }
  const duration =
    Number.isFinite(bgmVideo.duration) && bgmVideo.duration > 0
      ? bgmVideo.duration
      : MIN_BUFFER_SECONDS;
  const required = Math.min(MIN_BUFFER_SECONDS, duration);
  for (let i = 0; i < bgmVideo.buffered.length; i++) {
    if (bgmVideo.buffered.start(i) <= 0.5 && bgmVideo.buffered.end(i) >= required) {
      return true;
    }
  }
  return false;
}

/** 缓冲达标后从头开始带声音播放视频。 */
function revealVideo() {
  if (videoRevealed) {
    return;
  }
  videoRevealed = true;
  stopBufferCheck();
  hideLoading();
  if (bgmVideo.currentTime > 0.05) {
    try {
      bgmVideo.currentTime = 0;
    } catch {
      // 忽略 seek 异常
    }
  }
  bgmVideo.volume = 1;
  const promise = bgmVideo.play();
  if (!promise) {
    return;
  }
  promise.catch((error) => {
    console.warn('视频播放被浏览器拦截：', error);
    videoScreen.addEventListener(
      'click',
      () => {
        bgmVideo.play().catch(() => {});
      },
      { once: true },
    );
  });
}

/** 显示“加载中”过渡界面，静音预播放以继续缓冲并保留用户手势权限。 */
function startLoadingVideo() {
  videoRevealed = false;
  shell.dataset.screen = 'loading';
  videoScreen.hidden = false;
  showLoading();
  stopBufferCheck();
  bgmVideo.muted = false;
  bgmVideo.volume = 0;
  if (bgmVideo.currentTime > 0.05) {
    try {
      bgmVideo.currentTime = 0;
    } catch {
      // 忽略 seek 异常
    }
  }
  const promise = bgmVideo.play();
  if (promise) {
    promise.catch((error) => {
      console.warn('视频预加载播放失败：', error);
    });
  }
  bufferTimer = window.setInterval(() => {
    if (hasStableBuffer()) {
      revealVideo();
    }
  }, 120);
}

// 打开页面即开始加载视频
loadVideoSource(0);

/** 点击开始游戏：首页淡出，显示加载中过渡界面，缓冲稳定后自动播放视频。 */
startButton.addEventListener('click', () => {
  if (started) {
    return;
  }
  started = true;
  startScreen.classList.add('is-leaving');
  window.setTimeout(() => {
    startScreen.hidden = true;
    startScreen.classList.remove('is-leaving');
  }, 460);
  // 必须在点击事件内同步调用 play()，手机浏览器才允许后续带声音播放
  startLoadingVideo();
});
