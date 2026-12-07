//
//  demo.js · SimpleOfflineDemo 连通性测试页
//
//  **判定依据只有一个：`location.protocol`。**
//  离线包命中时主文档入口被改写成自定义 scheme（如 `simpleh5:`），
//  未命中 / 走线上回源时仍是 `https:`。除此之外任何东西都不能当作「已命中」的证据——
//  早期版本把标题和 `HTML 本地` 写死在 HTML 里，于是回源时页面也显示「已命中」，
//  这个页面作为验收工具就此失去意义（真实踩过）。
//
//  CSS / JS / 图片三行是「资源是否加载成功」，与「是否命中」是两件事：
//  回源时它们同样会成功。所以它们只用来验证链路完整性，不下结论。
//

(function () {
  'use strict';

  // SDK 注入的命中标记（见 MCH5OfflineConfiguration.injectedHitGlobalName）。
  // 命中才有值，未命中时是 undefined——但**它不能替代 protocol 判定**：
  // 未接 SDK 的 WebView 里两者都缺席，而这里只关心「协议是否已被改写」。
  var markerName = '__OFFLINE_PKG__';
  var marker = window[markerName];
  var isCustomScheme = location.protocol !== 'https:' && location.protocol !== 'http:';

  var verdict = document.getElementById('verdict');
  var htmlStatus = document.getElementById('html-status');
  var jsStatus = document.getElementById('js-status');
  var imgStatus = document.getElementById('img-status');
  var markerStatus = document.getElementById('marker-status');
  var cssStatus = document.getElementById('css-status');
  var loc = document.getElementById('loc');

  if (loc) loc.textContent = location.href;

  // 结论行：命中 / 回源，由 protocol 决定。
  if (verdict) {
    if (isCustomScheme) {
      verdict.textContent = '离线包已命中本地';
      verdict.className = 'hit';
    } else {
      verdict.textContent = '未命中 · 走线上回源';
      verdict.className = 'miss';
    }
  }
  if (htmlStatus) {
    htmlStatus.textContent = isCustomScheme ? '本地' : '线上';
    htmlStatus.className = isCustomScheme ? 'ok' : 'warn';
  }

  // 标记行：只用于确认 SDK 的注入脚本生效，不参与「是否命中」的结论。
  if (markerStatus) {
    if (marker && marker.hit === 1) {
      markerStatus.textContent = 'hit=1';
      markerStatus.className = 'ok';
    } else if (marker) {
      markerStatus.textContent = '存在但 hit≠1';
      markerStatus.className = 'warn';
    } else {
      markerStatus.textContent = '未注入';
      markerStatus.className = 'warn';
    }
  }

  if (jsStatus) {
    jsStatus.textContent = '已执行';
    jsStatus.className = 'ok';
  }

  // CSS 生效的判据：样式表里给 body 设一个探针颜色，读到即说明 CSS 真的加载了。
  if (cssStatus) {
    var probe = getComputedStyle(document.body).getPropertyValue('--demo-css-probe').trim();
    var cssOk = probe === 'ok';
    cssStatus.textContent = cssOk ? '已生效' : '未生效';
    cssStatus.className = cssOk ? 'ok' : 'warn';
  }

  // 图片行验证「链路完整性」，与是否命中无关：回源时它同样会成功。
  var probeImg = new Image();
  probeImg.onload = function () {
    if (!imgStatus) return;
    imgStatus.textContent = '已加载';
    imgStatus.className = 'ok';
  };
  probeImg.onerror = function () {
    if (!imgStatus) return;
    imgStatus.textContent = '失败';
    imgStatus.className = 'warn';
  };
  probeImg.src = './assets/mark.png';

  // WebP 探针：SDK 默认把 .webp 排除在本地命中之外（originOnlyResourceExtensions），
  // 于是这张图**应当来自线上**。两份文件刻意做成可分辨的：
  //   线上（GitHub Pages / 回源）128×128 绿底 ✓ ；离线包里 96×96 红底 ✗。
  // 判据用 naturalWidth，不依赖肉眼看图；img-status 那行验的是链路完整性，两者别混。
  var webpImg = document.getElementById('webp-probe');
  var webpStatus = document.getElementById('webp-status');
  var webpHint = document.getElementById('webp-hint');
  function setWebp(text, cls, hint) {
    if (webpStatus) {
      webpStatus.textContent = text;
      webpStatus.className = cls;
    }
    if (webpHint) webpHint.textContent = hint;
  }
  if (webpImg) {
    var reportWebp = function () {
      var width = webpImg.naturalWidth;
      if (width === 96) {
        // 只有这一种是**确定性结论**：主文档命中与否都可能读到包里的那份，一律说明过滤没生效。
        setWebp('本地包（过滤未生效）', 'warn',
          'WebP 探针：96px 红底 ✗ = 读了本地离线包。说明 originOnlyResourceExtensions '
          + '没有生效（或包里那份比线上先命中），需要检查配置。');
      } else if (width === 128) {
        // 线上那张。但「来自线上」只有在主文档已命中时才能证明是过滤带来的——
        // 整页走 https 时它当然也来自线上，那时什么都不能证明。
        if (isCustomScheme) {
          setWebp('线上（过滤生效）', 'ok',
            'WebP 探针：128px 绿底 ✓ = 来自线上，而本页主文档已命中离线包。'
            + '这正是 .webp 被过滤掉、走回源的预期结果。');
        } else {
          setWebp('线上（本页未命中，无法判定）', 'warn',
            'WebP 探针：128px 绿底 ✓ = 来自线上。但本页主文档本身就没命中离线包，'
            + '这张图走线上是理所当然的，不能据此判断过滤是否生效。'
            + '先把页面弄成命中状态（标题为绿色「离线包已命中本地」）再看这里。');
        }
      } else {
        setWebp('尺寸异常 ' + width + 'px', 'warn',
          'WebP 探针：拿到 ' + width + 'px，既不是线上的 128 也不是包里的 96。'
          + '可能命中了旧版本的包，或线上文件被换掉了。');
      }
    };
    if (webpImg.complete && webpImg.naturalWidth > 0) {
      reportWebp();
    } else {
      webpImg.addEventListener('load', reportWebp);
      webpImg.addEventListener('error', function () {
        setWebp('加载失败', 'warn',
          'WebP 探针：图片加载失败。先确认 assets/probe.webp 已随页面一起发布（线上与包内都要有）。');
      });
    }
  }

  var mark = document.getElementById('mark');
  if (mark) {
    if (isCustomScheme) {
      mark.textContent = '✓';
      mark.className = 'mark ok';
    } else {
      mark.textContent = '!';
      mark.className = 'mark warn';
    }
  }
})();
