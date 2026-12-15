/* 轻笺官网 交互脚本 */
(function () {
  'use strict';

  var REPO = 'lpf-exclusive/QingJian';
  var API = 'https://api.github.com/repos/' + REPO + '/releases/latest';
  // 版本号与下载直链一律在运行时获取，本文件不写死任何版本。
  // 经实测，本方式取发布信息更稳定；拉取失败时保留占位，
  // 绝不回退到旧版本号或旧安装包。
  // 拉取失败时保留 HTML 里的「最新版」占位与 releases/latest 页面链接，
  // 绝不回退到写死的旧版本号或旧安装包。

  /* ---------- 主题切换 ---------- */
  var THEME_KEY = 'qj-site-theme';
  var root = document.documentElement;

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    var btn = document.getElementById('themeToggle');
    if (btn) btn.setAttribute('aria-label', theme === 'dark' ? '切换到浅色' : '切换到深色');
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (!saved) {
      saved = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
        ? 'dark' : 'light';
    }
    applyTheme(saved);
  }

  function bindTheme() {
    var btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------- 移动端导航 ---------- */
  function bindNav() {
    var burger = document.getElementById('navBurger');
    var links = document.getElementById('navLinks');
    if (!burger || !links) return;
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        links.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- 版本拉取 ---------- */
  // 接收完整版本标签（形如 v2.x）；未取到数据时 HTML 占位为「最新版」
  function setVersion(v) {
    var nodes = document.querySelectorAll('#heroVersion, #downloadVersion');
    Array.prototype.forEach.call(nodes, function (n) { n.textContent = v; });
  }

  function assetUrl(assets, re) {
    if (!assets) return null;
    for (var i = 0; i < assets.length; i++) {
      if (re.test(assets[i].name)) return assets[i].browser_download_url;
    }
    return null;
  }

  // 从发布资产取真实文件名（用于拼 Gitee 免版本号直链），不写死版本
  function assetName(assets, re) {
    if (!assets) return null;
    for (var i = 0; i < assets.length; i++) {
      if (re.test(assets[i].name)) return assets[i].name;
    }
    return null;
  }

  // 体积取自发布资产，不写死 MB 数字
  function assetSizeMB(assets, re) {
    if (!assets) return null;
    for (var i = 0; i < assets.length; i++) {
      var a = assets[i];
      if (re.test(a.name) && typeof a.size === 'number' && a.size > 0) {
        return Math.max(1, Math.ceil(a.size / 1048576));
      }
    }
    return null;
  }

  function setSize(id, mb) {
    if (!mb) return; // 取不到就保留 HTML 里的「数 MB 量级」占位
    var n = document.getElementById(id);
    if (n) n.textContent = '约 ' + mb + ' MB';
  }

  function fetchLatest() {
    if (!window.fetch) return; // 老浏览器：保留「最新版」占位与 Releases 页链接
    // cache-buster：releases/latest 同一 URL 可能返缓存旧值（此前发版时踩过）
    window.fetch(API + '?_cb=' + Date.now(), { headers: { 'Accept': 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error('bad status ' + r.status); return r.json(); })
      .then(function (data) {
        var tag = data.tag_name || '';
        if (tag) setVersion(/^v/i.test(tag) ? tag : 'v' + tag);
        var GITEE_LATEST = 'https://gitee.com/lpf-exclusive/QingJian/releases/download/latest/';
        var setupRe = /QingJian_.*_x64-setup\.(exe)$/i;
        var debRe = /QingJian_.*_amd64\.(deb)$/i;
        var setup = assetUrl(data.assets, setupRe);
        if (setup) {
          var hs = document.getElementById('heroDownload');
          var ds = document.getElementById('dlSetup');
          if (hs) hs.href = setup;
          if (ds) ds.href = setup;
          // Gitee 备用直链：文件名取自 GitHub 实时资产名，latest 段跟随 Gitee 最新 Release
          var gs = document.getElementById('dlSetupGitee');
          var setupName = assetName(data.assets, setupRe);
          if (gs && setupName) gs.href = GITEE_LATEST + setupName;
        }
        var deb = assetUrl(data.assets, debRe);
        if (deb) {
          var dl = document.getElementById('dlLinux');
          if (dl) dl.href = deb;
          var gd = document.getElementById('dlLinuxGitee');
          var debName = assetName(data.assets, debRe);
          if (gd && debName) gd.href = GITEE_LATEST + debName;
        }
        setSize('heroWinSize', assetSizeMB(data.assets, /QingJian_.*_x64-setup[.]exe$/i));
        setSize('heroDebSize', assetSizeMB(data.assets, /QingJian_.*_amd64[.]deb$/i));
      })
      .catch(function (err) {
        // 失败要出声；页面仍可用：按钮指向永远有效的 releases/latest 页面
        if (window.console && console.warn) {
          console.warn('[QingJian] 最新版本获取失败，已保留 Releases 页链接：',
            err && err.message ? err.message : err);
        }
      });
  }

  /* ---------- 初始化 ---------- */
  function init() {
    initTheme();
    bindTheme();
    bindNav();
    fetchLatest();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
