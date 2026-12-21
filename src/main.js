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
bgmVideo.src = './src/assets/bgm.mp4';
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

shell.append(startScreen, videoScreen);
root.append(shell);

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

let started = false;

/** 播放视频；若被浏览器拦截，则在下一次点击屏幕时重试。 */
function playVideo() {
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

/** 点击开始游戏：首页淡出并隐藏，直接全屏播放视频（带声音）。 */
startButton.addEventListener('click', () => {
  if (started) {
    return;
  }
  started = true;
  shell.dataset.screen = 'video';
  videoScreen.hidden = false;
  startScreen.classList.add('is-leaving');
  // 必须在点击事件内同步调用 play()，手机浏览器才允许带声音播放
  playVideo();
  window.setTimeout(() => {
    startScreen.hidden = true;
    startScreen.classList.remove('is-leaving');
  }, 460);
});
