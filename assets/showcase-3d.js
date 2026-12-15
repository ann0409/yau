'use strict';
(function () {
  const mount = document.getElementById('yuelao-3d-showcase');
  if (!mount) return;

  if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
    mount.innerHTML =
      '<div class="yl-3d-error-box">3D 檢視元件載入失敗，請確認網路連線後重新整理頁面。</div>';
    return;
  }

  /* 對齊 Three.js r128 線性空間，避免 sRGBEncoding 造成原木發白與白色模型平掉 */
  function srgbColor(hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  const ITEMS = [
    {
      id: 1, category: 'ritual', art: 'yuan_sticks', name: '緣籤筒',
      shortDesc: '收藏籤意・祈願好緣', price: 280, badge: '熱銷', scaleBoost: 1.0,
      defaultFinish: { color: 0xfaf7f2, roughness: 0.60, metalness: 0.01 },
      desc: '白色緣籤筒與籤支造型文創擺件，象徵一份靜靜收藏的心願。'
    },
    {
      id: 2, category: 'ritual', art: 'book', name: '良緣簿',
      shortDesc: '記錄心願・留住緣分', price: 220, badge: '典藏', scaleBoost: 0.94,
      defaultFinish: { color: 0xae774d, roughness: 0.56, metalness: 0.03 },
      desc: '迷你簿冊造型的祈福選物，以良緣記事為主題，適合收藏擺放。'
    },
    {
      id: 3, category: 'decor', art: 'heart_ornament', name: '緣心擺飾',
      shortDesc: '招來緣分・守護情緣', price: 320, badge: '熱銷', scaleBoost: 1.0,
      defaultFinish: { color: 0xae774d, roughness: 0.56, metalness: 0.03 },
      desc: '心形與花飾相結合的緣分擺飾，以溫暖木質色調傳遞祝福。'
    },
    {
      id: 4, category: 'decor', art: 'thread_spool', name: '緣線柱',
      shortDesc: '牽起紅線・連結良緣', price: 260, badge: '牽線', scaleBoost: 0.94,
      defaultFinish: { color: 0xae774d, roughness: 0.56, metalness: 0.03 },
      desc: '以繞線與愛心為設計意象的桌上祈福擺飾，寓意珍惜相遇連結。'
    },
    {
      id: 5, category: 'decor', art: 'moon_old', name: '月老公仔',
      shortDesc: '月老庇佑・姻緣順遂', price: 380, badge: '主打', scaleBoost: 1.02,
      defaultFinish: { color: 0xae774d, roughness: 0.56, metalness: 0.03 },
      desc: '以微笑月老形象設計的收藏公仔，傳遞溫潤喜氣的祝福心意。'
    },
    {
      id: 6, category: 'carry', art: 'white_charm', name: '緣符瓶',
      shortDesc: '納緣祈福・隨身守護', price: 180, badge: '新品', scaleBoost: 0.96,
      defaultFinish: { color: 0xfaf7f2, roughness: 0.60, metalness: 0.01 },
      desc: '小巧的緣字護符造型文創飾物，將日常祝福收藏在身邊。'
    }
  ];

  const FINISH_OVERRIDES = {
    ivory: { color: 0xfaf7f2, roughness: 0.60, metalness: 0.01 },
    pink:  { color: 0xce8e8b, roughness: 0.56, metalness: 0.02 },
    wood:  { color: 0xae774d, roughness: 0.56, metalness: 0.03 },
    gold:  { color: 0xcca56b, roughness: 0.36, metalness: 0.38 }
  };

  /* 對齊 #CEB5AD 柔霧玫瑰奶茶背景，僅讓兩側模型輕微退色保有景深 */
  const bgLinear = srgbColor(0xceb5ad);

  let visibleItems = ITEMS.slice();
  let currentCategory = 'all';
  let activePos = 0;
  let targetCarousel = 0;
  let currentCarousel = 0;
  let finishMode = 'original';

  let heroSpinY = 0;
  let heroTiltX = 0.08;
  let targetHeroSpinY = 0;
  let targetHeroTiltX = 0.08;
  let autoRotate = true;
  let resumeTimer = null;

  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragLastX = 0;
  let dragLastY = 0;
  let dragMoved = 0;
  let dragLockedHorizontal = false;

  const baseGeoCache = {};
  const pendingLoads = {};
  const slotMap = new Map();
  let prefetchRunning = false;

  mount.setAttribute('tabindex', '0');
  mount.innerHTML = `
    <div class="yl-3d-header">
      <span class="yl-3d-eyebrow" id="yl-3d-eyebrow">06 / THE COMPLETE COLLECTION</span>
      <h2 class="yl-3d-heading" id="shop-title">本店 <em>熱賣選物</em></h2>
    </div>

    <div class="yl-3d-stage" id="yl-3d-stage">
      <canvas id="yl-3d-canvas"></canvas>
      <div class="yl-3d-loading" id="yl-3d-loading">載入 3D 模型中…</div>
      <button type="button" class="yl-3d-nav yl-3d-prev" id="yl-3d-prev" aria-label="上一款商品">‹</button>
      <button type="button" class="yl-3d-nav yl-3d-next" id="yl-3d-next" aria-label="下一款商品">›</button>
      <div class="yl-3d-fallback" id="yl-3d-fallback" hidden>
        <p id="yl-3d-fallback-msg"></p>
        <button type="button" class="yl-3d-cta-primary" id="yl-3d-pick-btn">選擇 .glb 檔案預覽</button>
        <input type="file" id="yl-3d-file-input" accept=".glb,.gltf" hidden />
      </div>
    </div>

    <div class="yl-3d-guide" id="yl-3d-guide">
      <span>↔ DRAG 360° 旋轉 · 點擊左右切換 ↔</span>
    </div>

    <div class="yl-3d-meta" id="yl-3d-meta">
      <span class="yl-3d-counter" id="yl-3d-counter">01 / 06 — 3D STUDIO</span>
      <h3 class="yl-3d-title">
        <span id="yl-3d-name">緣籤筒</span>
        <span class="yl-3d-dash" aria-hidden="true">—</span>
        <span class="yl-3d-price" id="yl-3d-price">NT$ 280</span>
      </h3>
      <p class="yl-3d-subtitle" id="yl-3d-subtitle"></p>

      <div class="yl-3d-swatches" role="group" aria-label="預覽材質色調">
        <button type="button" class="yl-swatch active" data-finish="original" title="實物原色" aria-label="實物原色" aria-pressed="true"></button>
        <button type="button" class="yl-swatch" data-finish="ivory" title="霧白陶瓷" aria-label="霧白陶瓷" aria-pressed="false"></button>
        <button type="button" class="yl-swatch" data-finish="pink" title="乾燥玫瑰粉" aria-label="乾燥玫瑰粉" aria-pressed="false"></button>
        <button type="button" class="yl-swatch" data-finish="wood" title="焦糖原木" aria-label="焦糖原木" aria-pressed="false"></button>
        <button type="button" class="yl-swatch" data-finish="gold" title="霧香檳金" aria-label="霧香檳金" aria-pressed="false"></button>
      </div>

      <div class="yl-3d-cta-group">
        <button type="button" class="yl-3d-cta-primary" id="yl-3d-detail" data-detail="1">
          <span>查看商品</span>
          <span class="yl-arrow-glyph" aria-hidden="true">→</span>
        </button>
        <button type="button" class="yl-3d-cta-link" id="yl-3d-add" data-add="1">
          直接放入結緣袋 ＋
        </button>
      </div>
    </div>

    <div class="yl-3d-tabs-shell" id="yl-3d-tabs-shell">
      <div class="yl-3d-tabs" id="yl-3d-tabs" role="tablist" aria-label="選擇 3D 商品"></div>
    </div>
  `;

  const stage = document.getElementById('yl-3d-stage');
  const canvas = document.getElementById('yl-3d-canvas');
  const loadingEl = document.getElementById('yl-3d-loading');
  const prevBtn = document.getElementById('yl-3d-prev');
  const nextBtn = document.getElementById('yl-3d-next');
  const guideEl = document.getElementById('yl-3d-guide');
  const metaEl = document.getElementById('yl-3d-meta');
  const tabsShellEl = document.getElementById('yl-3d-tabs-shell');
  const tabsEl = document.getElementById('yl-3d-tabs');
  const fallbackEl = document.getElementById('yl-3d-fallback');
  const fallbackMsgEl = document.getElementById('yl-3d-fallback-msg');
  const fileInput = document.getElementById('yl-3d-file-input');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 2, 0.1, 40);
  camera.position.set(0, 0.14, 5.1);
  camera.lookAt(0, -0.02, 0);

  /* 斜側展間打光（線性色彩），讓白色浮雕愛心、字樣與原木立體度清楚浮現 */
  const hemi = new THREE.HemisphereLight(0xfff9f3, 0x84675f, 0.56);
  hemi.color.convertSRGBToLinear();
  hemi.groundColor.convertSRGBToLinear();
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4e8, 1.55);
  keyLight.color.convertSRGBToLinear();
  keyLight.position.set(5.2, 5.4, 3.6);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xe5d5cf, 0.34);
  fillLight.color.convertSRGBToLinear();
  fillLight.position.set(-5.0, 0.2, 3.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfff8f2, 0.58);
  rimLight.color.convertSRGBToLinear();
  rimLight.position.set(-3.4, 3.8, -4.8);
  scene.add(rimLight);

  /* 柔邊暖可可接觸陰影 */
  function createSoftShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    g.addColorStop(0, 'rgba(58, 36, 30, 0.30)');
    g.addColorStop(0.48, 'rgba(58, 36, 30, 0.11)');
    g.addColorStop(1, 'rgba(58, 36, 30, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 2.5),
    new THREE.MeshBasicMaterial({ map: createSoftShadowTexture(), transparent: true, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -1.14, 0.68);
  scene.add(shadowPlane);

  const carouselGroup = new THREE.Group();
  scene.add(carouselGroup);

  function getFinishSpec(item) {
    if (finishMode !== 'original' && FINISH_OVERRIDES[finishMode]) {
      return FINISH_OVERRIDES[finishMode];
    }
    return item.defaultFinish;
  }

  ITEMS.forEach(item => {
    const root = new THREE.Group();
    root.visible = false;
    const spinPivot = new THREE.Group();
    root.add(spinPivot);
    carouselGroup.add(root);

    const spec = getFinishSpec(item);
    const baseColor = srgbColor(spec.color);
    const material = new THREE.MeshStandardMaterial({
      color: baseColor.clone(),
      roughness: spec.roughness,
      metalness: spec.metalness,
      side: THREE.DoubleSide
    });

    slotMap.set(item.art, { item, root, spinPivot, material, baseColor, loaded: false, reveal: 0 });
  });

  function updateAllSlotMaterials() {
    slotMap.forEach(slot => {
      const spec = getFinishSpec(slot.item);
      slot.baseColor.copy(srgbColor(spec.color));
      slot.material.roughness = spec.roughness;
      slot.material.metalness = spec.metalness;
      slot.material.needsUpdate = true;
    });
  }

  function normalizeModel(obj, scaleBoost) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const factor = (1.88 * (scaleBoost || 1)) / maxDim;

    const wrapper = new THREE.Group();
    obj.position.sub(center);
    const inner = new THREE.Group();
    inner.add(obj);
    inner.scale.setScalar(factor);
    wrapper.add(inner);

    wrapper.traverse(child => {
      if (child.isMesh && !child.geometry.attributes.normal) {
        child.geometry.computeVertexNormals();
      }
    });
    return wrapper;
  }

  function attachModelToSlot(art, normalizedGroup) {
    const slot = slotMap.get(art);
    if (!slot || slot.loaded) return;
    const clone = normalizedGroup.clone();
    clone.traverse(child => {
      if (child.isMesh) child.material = slot.material;
    });
    slot.spinPivot.add(clone);
    slot.loaded = true;
    slot.reveal = 0;

    const cur = getActiveItem();
    if (cur && cur.art === art) {
      loadingEl.hidden = true;
      fallbackEl.hidden = true;
    }
  }

  function base64ToArrayBuffer(base64) {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  const loader = new THREE.GLTFLoader();

  function parseGLBBuffer(buffer, scaleBoost) {
    return new Promise((resolve, reject) => {
      loader.parse(buffer, '', gltf => resolve(normalizeModel(gltf.scene, scaleBoost)), reject);
    });
  }

  function loadViaScriptBundle(item) {
    return new Promise((resolve, reject) => {
      const store = window.__YUELAO_GLB__;
      if (store && typeof store[item.art] === 'string') {
        const b64 = store[item.art];
        delete store[item.art];
        try { resolve(parseGLBBuffer(base64ToArrayBuffer(b64), item.scaleBoost)); }
        catch (err) { reject(err); }
        return;
      }
      const script = document.createElement('script');
      script.src = `assets/models/${item.art}.js`;
      script.async = true;
      script.onload = () => {
        script.remove();
        const loadedStore = window.__YUELAO_GLB__;
        if (loadedStore && typeof loadedStore[item.art] === 'string') {
          const b64 = loadedStore[item.art];
          delete loadedStore[item.art];
          try { resolve(parseGLBBuffer(base64ToArrayBuffer(b64), item.scaleBoost)); }
          catch (err) { reject(err); }
        } else {
          reject(new Error('Missing model payload'));
        }
      };
      script.onerror = () => { script.remove(); reject(new Error('Failed to load model bundle')); };
      document.head.appendChild(script);
    });
  }

  function loadViaHttpGLB(item) {
    return new Promise((resolve, reject) => {
      loader.load(`assets/products/${item.art}.glb`, gltf => resolve(normalizeModel(gltf.scene, item.scaleBoost)), undefined, reject);
    });
  }

  function ensureModelLoaded(item) {
    if (!item) return Promise.resolve(null);
    if (baseGeoCache[item.art]) {
      attachModelToSlot(item.art, baseGeoCache[item.art]);
      return Promise.resolve(baseGeoCache[item.art]);
    }
    if (pendingLoads[item.art]) return pendingLoads[item.art];

    const task = loadViaScriptBundle(item)
      .catch(err => {
        if (location.protocol !== 'file:') return loadViaHttpGLB(item);
        throw err;
      })
      .then(group => {
        baseGeoCache[item.art] = group;
        attachModelToSlot(item.art, group);
        delete pendingLoads[item.art];
        return group;
      })
      .catch(err => {
        delete pendingLoads[item.art];
        throw err;
      });

    pendingLoads[item.art] = task;
    return task;
  }

  function scheduleNeighborPrefetch() {
    if (prefetchRunning || !visibleItems.length) return;
    const len = visibleItems.length;
    const order = [];
    const seen = new Set();
    const pushItem = it => {
      if (!it || seen.has(it.art)) return;
      seen.add(it.art);
      if (!baseGeoCache[it.art]) order.push(it);
    };

    pushItem(visibleItems[activePos]);
    for (let step = 1; step <= len; step++) {
      pushItem(visibleItems[(activePos + step) % len]);
      pushItem(visibleItems[(activePos - step + len) % len]);
    }
    ITEMS.forEach(pushItem);
    if (!order.length) return;

    prefetchRunning = true;
    let idx = 0;
    function loadNext() {
      if (idx >= order.length) { prefetchRunning = false; return; }
      const nextItem = order[idx++];
      if (baseGeoCache[nextItem.art]) { loadNext(); return; }
      ensureModelLoaded(nextItem).catch(() => {}).finally(() => setTimeout(loadNext, idx <= 2 ? 70 : 180));
    }
    loadNext();
  }

  const getActiveItem = () => (visibleItems.length ? visibleItems[activePos] : null);
  const pad2 = n => String(n).padStart(2, '0');

  function renderTabs() {
    tabsEl.innerHTML = visibleItems.map((item, i) => `
      <button type="button" role="tab" aria-selected="${i === activePos}"
        class="yl-3d-tab ${i === activePos ? 'active' : ''}" data-pos="${i}">${item.name}</button>
    `).join('');

    tabsEl.querySelectorAll('.yl-3d-tab').forEach(btn => {
      btn.addEventListener('click', () => goToPos(Number(btn.dataset.pos)));
    });

    const activeBtn = tabsEl.querySelector('.yl-3d-tab.active');
    if (activeBtn && tabsEl.scrollWidth > tabsEl.clientWidth) {
      const targetLeft = activeBtn.offsetLeft - (tabsEl.clientWidth - activeBtn.offsetWidth) / 2;
      tabsEl.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }

  function updateUI() {
    const len = visibleItems.length;
    const isEmpty = len === 0;
    stage.classList.toggle('is-empty', isEmpty);
    guideEl.hidden = isEmpty;
    metaEl.hidden = isEmpty;
    tabsShellEl.hidden = isEmpty;
    prevBtn.hidden = len <= 1;
    nextBtn.hidden = len <= 1;
    shadowPlane.visible = !isEmpty;

    document.getElementById('yl-3d-eyebrow').textContent = `${pad2(len)} / THE COMPLETE COLLECTION`;
    if (isEmpty) { loadingEl.hidden = true; fallbackEl.hidden = true; return; }

    const item = visibleItems[activePos];
    document.getElementById('yl-3d-counter').textContent = `${pad2(activePos + 1)} / ${pad2(len)} — 3D STUDIO`;
    document.getElementById('yl-3d-name').textContent = item.name;
    document.getElementById('yl-3d-price').textContent = `NT$ ${item.price.toLocaleString('zh-TW')}`;
    document.getElementById('yl-3d-subtitle').textContent = item.shortDesc;
    document.getElementById('yl-3d-detail').setAttribute('data-detail', String(item.id));
    document.getElementById('yl-3d-add').setAttribute('data-add', String(item.id));
    renderTabs();

    const slot = slotMap.get(item.art);
    fallbackEl.hidden = true;
    if (slot && slot.loaded) {
      loadingEl.hidden = true;
    } else {
      loadingEl.hidden = false;
      ensureModelLoaded(item).catch(() => {
        const cur = getActiveItem();
        if (!cur || cur.art !== item.art) return;
        loadingEl.hidden = true;
        fallbackMsgEl.innerHTML = location.protocol === 'file:'
          ? `找不到 <code>assets/models/${item.art}.js</code>。<br>請改用 <strong>Live Server</strong> 開啟，或先完整解壓縮 ZIP 再雙擊開啟。`
          : `找不到 <code>assets/models/${item.art}.js</code> 或 <code>assets/products/${item.art}.glb</code>。`;
        fallbackEl.hidden = false;
      });
    }
    scheduleNeighborPrefetch();
  }

  function resetHeroOrientation() {
    targetHeroSpinY = 0;
    targetHeroTiltX = 0.08;
    heroSpinY = heroSpinY % (Math.PI * 2);
    if (heroSpinY > Math.PI) heroSpinY -= Math.PI * 2;
    if (heroSpinY < -Math.PI) heroSpinY += Math.PI * 2;
  }

  function stepItem(delta) {
    const len = visibleItems.length;
    if (len <= 1) return;
    activePos = (activePos + delta + len) % len;
    targetCarousel = len >= 3 ? targetCarousel + delta : activePos;
    resetHeroOrientation();
    updateUI();
  }

  function goToPos(nextPos) {
    const len = visibleItems.length;
    if (len <= 1 || nextPos === activePos) return;
    if (len >= 3) {
      let diff = ((nextPos - activePos) % len + len) % len;
      if (diff > len / 2) diff -= len;
      targetCarousel += diff;
    } else {
      targetCarousel = nextPos;
    }
    activePos = nextPos;
    resetHeroOrientation();
    updateUI();
  }

  function pauseAutoRotateBriefly() {
    autoRotate = false;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { autoRotate = true; }, 2400);
  }

  canvas.addEventListener('pointerdown', e => {
    if (dragPointerId !== null) return;
    dragPointerId = e.pointerId;
    dragStartX = dragLastX = e.clientX;
    dragStartY = dragLastY = e.clientY;
    dragMoved = 0;
    dragLockedHorizontal = false;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });

  canvas.addEventListener('pointermove', e => {
    if (dragPointerId === null) {
      if (e.pointerType === 'mouse' && visibleItems.length > 1) {
        const rect = canvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / (rect.width || 1);
        canvas.classList.toggle('is-side-hover', relX < 0.30 || relX > 0.70);
      }
      return;
    }
    if (e.pointerId !== dragPointerId) return;

    const dx = e.clientX - dragLastX;
    const dy = e.clientY - dragLastY;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    dragMoved += Math.hypot(dx, dy);

    if (!dragLockedHorizontal && dragMoved > 6) {
      const totalX = Math.abs(e.clientX - dragStartX);
      const totalY = Math.abs(e.clientY - dragStartY);
      if (totalX >= totalY * 0.75 || e.pointerType === 'mouse') {
        dragLockedHorizontal = true;
      } else {
        dragPointerId = null;
        try { canvas.releasePointerCapture(e.pointerId); } catch {}
        return;
      }
    }

    if (dragLockedHorizontal) {
      pauseAutoRotateBriefly();
      targetHeroSpinY += dx * 0.013;
      targetHeroTiltX = Math.max(-0.48, Math.min(0.62, targetHeroTiltX + dy * 0.006));
    }
  });

  function handlePointerEnd(e) {
    if (e.pointerId !== dragPointerId) return;
    const wasTap = dragMoved < 9;
    const endX = e.clientX;
    dragPointerId = null;
    dragLockedHorizontal = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}

    if (wasTap && visibleItems.length > 1) {
      const rect = canvas.getBoundingClientRect();
      const relX = (endX - rect.left) / (rect.width || 1);
      if (relX < 0.32) stepItem(-1);
      else if (relX > 0.68) stepItem(1);
    }
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);
  canvas.addEventListener('pointerleave', () => canvas.classList.remove('is-side-hover'));
  prevBtn.addEventListener('click', () => stepItem(-1));
  nextBtn.addEventListener('click', () => stepItem(1));

  mount.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepItem(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepItem(1); }
  });

  mount.querySelectorAll('.yl-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      finishMode = btn.dataset.finish || 'original';
      mount.querySelectorAll('.yl-swatch').forEach(b => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      updateAllSlotMaterials();
    });
  });

  function loadLocalFile(file) {
    const item = getActiveItem();
    if (!file || !item) return;
    fallbackEl.hidden = true;
    loadingEl.hidden = false;
    file.arrayBuffer()
      .then(buf => parseGLBBuffer(buf, item.scaleBoost))
      .then(group => {
        baseGeoCache[item.art] = group;
        const slot = slotMap.get(item.art);
        if (slot) {
          while (slot.spinPivot.children.length) slot.spinPivot.remove(slot.spinPivot.children[0]);
          slot.loaded = false;
        }
        attachModelToSlot(item.art, group);
      })
      .catch(() => {
        loadingEl.hidden = true;
        fallbackMsgEl.textContent = `「${file.name}」無法解析，請確認為有效的 .glb / .gltf 檔案。`;
        fallbackEl.hidden = false;
      });
  }

  document.getElementById('yl-3d-pick-btn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => {
    if (e.target.files && e.target.files[0]) loadLocalFile(e.target.files[0]);
    e.target.value = '';
  });
  stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('is-dragover'); });
  stage.addEventListener('dragleave', () => stage.classList.remove('is-dragover'));
  stage.addEventListener('drop', e => {
    e.preventDefault();
    stage.classList.remove('is-dragover');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadLocalFile(file);
  });

  const searchInput = document.getElementById('product-search');
  const sortSelect = document.getElementById('product-sort');
  const emptyState = document.getElementById('product-empty');

  function applyFilter() {
    const prevItem = getActiveItem();
    const keyword = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const list = ITEMS.filter(item => {
      const catOk = currentCategory === 'all' || item.category === currentCategory;
      return catOk && (item.name + item.shortDesc + item.desc + item.badge).toLowerCase().includes(keyword);
    });
    const sortVal = sortSelect ? sortSelect.value : 'default';
    if (sortVal === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortVal === 'price-desc') list.sort((a, b) => b.price - a.price);

    visibleItems = list;
    if (emptyState) emptyState.hidden = list.length !== 0;

    if (list.length > 0) {
      const keepIdx = prevItem ? list.findIndex(it => it.id === prevItem.id) : -1;
      activePos = keepIdx !== -1 ? keepIdx : 0;
      targetCarousel = activePos;
      currentCarousel = activePos;
      resetHeroOrientation();
    } else {
      activePos = 0;
    }
    updateUI();
  }

  document.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => { currentCategory = btn.dataset.category || 'all'; applyFilter(); });
  });
  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (sortSelect) sortSelect.addEventListener('change', applyFilter);

  let stageAspect = 2;
  function resize() {
    const w = stage.clientWidth || window.innerWidth || 800;
    const h = stage.clientHeight || 350;
    stageAspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = stageAspect;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);

  const startTime = performance.now();
  const tempColor = new THREE.Color();

  function animate(now) {
    requestAnimationFrame(animate);
    const t = (now - startTime) * 0.001;

    currentCarousel += (targetCarousel - currentCarousel) * 0.095;
    if (autoRotate && dragPointerId === null) targetHeroSpinY += 0.0045;
    heroSpinY += (targetHeroSpinY - heroSpinY) * 0.11;
    heroTiltX += (targetHeroTiltX - heroTiltX) * 0.11;

    const halfWidthAtSide = 6.35 * Math.tan(THREE.MathUtils.degToRad(17)) * stageAspect;
    const spreadX = Math.max(1.30, Math.min(2.75, halfWidthAtSide * 0.56));
    const isNarrow = stageAspect < 1.3;
    const centerScale = isNarrow ? 1.06 : 1.15;
    const sideScale = isNarrow ? 0.56 : 0.65;

    const visibleSet = new Set();
    const len = visibleItems.length;

    for (let k = 0; k < len; k++) {
      const item = visibleItems[k];
      visibleSet.add(item.art);
      const slot = slotMap.get(item.art);
      if (!slot || !slot.loaded) continue;

      let offset = len === 1 ? 0 : (len === 2 ? k - currentCarousel : (k - currentCarousel) % len);
      if (len >= 3) {
        if (offset > len / 2) offset -= len;
        if (offset < -len / 2) offset += len;
      }

      const absOff = Math.abs(offset);
      if (absOff >= 1.88) { slot.root.visible = false; continue; }

      slot.root.visible = true;
      slot.reveal += (1 - slot.reveal) * 0.12;

      const focus = Math.max(0, 1 - absOff);
      const farFade = absOff <= 1 ? 1 : Math.max(0, 1 - (absOff - 1) / 0.88);
      const baseScale = absOff <= 1
        ? sideScale + (centerScale - sideScale) * Math.pow(focus, 1.25)
        : sideScale * (0.25 + 0.75 * farFade);

      slot.root.position.set(
        Math.sign(offset) * Math.pow(absOff, 0.94) * spreadX,
        0.04 + Math.sin(t * 1.4 + item.id * 0.9) * (0.038 * focus + 0.012),
        0.68 - Math.pow(absOff, 1.1) * 1.85
      );
      slot.root.scale.setScalar(Math.max(0.001, baseScale * (0.76 + 0.24 * slot.reveal)));

      const sideYaw = -Math.sign(offset) * 0.48 + Math.sin(t * 0.5 + item.id) * 0.07;
      slot.spinPivot.rotation.y = sideYaw + (heroSpinY - sideYaw) * focus;
      slot.spinPivot.rotation.x = 0.05 + (heroTiltX - 0.05) * focus;

      /* 單層輕微景深混色（16%），保留兩側焦糖原木與霧白陶瓷的真實色澤 */
      const dimMix = Math.min(0.62, Math.pow(absOff, 1.0) * 0.16 + (1 - slot.reveal) * 0.30);
      tempColor.copy(slot.baseColor).lerp(bgLinear, dimMix);
      slot.material.color.copy(tempColor);
    }

    slotMap.forEach((slot, art) => {
      if (!visibleSet.has(art)) slot.root.visible = false;
    });

    const shadowPulse = 1 - Math.sin(t * 1.4) * 0.035;
    shadowPlane.scale.set(shadowPulse, shadowPulse, 1);

    renderer.render(scene, camera);
  }

  const params = new URLSearchParams(location.search);
  const q = params.get('item') || params.get('id');
  if (q) {
    const found = visibleItems.findIndex(it => it.art === q || String(it.id) === q);
    if (found !== -1) activePos = targetCarousel = currentCarousel = found;
  }

  updateUI();
  resize();
  requestAnimationFrame(animate);

  /* 同步商品詳情彈窗：依目前選中的商品或材質色票更新彈窗圖片 */
  window.onYuelaoProductDetailOpen = function (product) {
    const imgEl = document.querySelector('#detail-image .product-photo');
    if (!imgEl || !product) return;
    const matchItem = ITEMS.find(it => it.id === product.id || it.art === product.art) || ITEMS[activePos];
    const spec = matchItem ? getFinishSpec(matchItem) : null;
    if (spec && finishMode !== 'original') {
      const hex = spec.color.toString(16).padStart(6, '0');
      imgEl.style.filter = `drop-shadow(0 8px 18px rgba(51, 32, 29, 0.16))`;
      imgEl.style.backgroundColor = `#${hex}`;
    } else {
      imgEl.style.filter = '';
      imgEl.style.backgroundColor = '';
    }
  };
})();
