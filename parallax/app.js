/* ==========================================================================
   霧階茶室 (Wujie Tea House) - Reversible 2.5D Scroll Engine & QA Hooks
   ========================================================================== */

(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const IS_SCREENSHOT = params.get('screenshot') === '1';
  const PARAM_P = params.has('p') ? clamp01(parseFloat(params.get('p'))) : null;
  const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COARSE_POINTER_QUERY = window.matchMedia('(pointer: coarse)');

  function isReducedMotion() {
    return params.get('reducedMotion') === '1' || REDUCED_MOTION_QUERY.matches;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function clamp01(v) {
    return Number.isFinite(v) ? clamp(v, 0, 1) : 0;
  }

  function norm(p, a, b) {
    if (b <= a) return p >= b ? 1 : 0;
    return clamp01((p - a) / (b - a));
  }

  function smoothstep(t) {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Timeline Windows (5 scenes + 4 one-way / parting transitions)
  const T = {
    t1: [0.14, 0.21], // S1 -> S2 lateral cypress pillar
    t2: [0.36, 0.43], // S2 -> S3 vertical timber ledge
    t3: [0.58, 0.65], // S3 -> S4 parting shoji doors
    t4: [0.80, 0.87], // S4 -> S5 lateral slate pier
  };

  // DOM References
  const loader = document.getElementById('stage-loader');
  const chrome = document.getElementById('corner-chrome');
  const brandHome = document.getElementById('brand-home');
  const scrollTrack = document.getElementById('scroll-track');

  const scenes = {
    1: {
      el: document.getElementById('scene-1'),
      scene: document.getElementById('s1-scene'),
      mid: document.getElementById('s1-mid'),
      near: document.getElementById('s1-near'),
      title: document.getElementById('cover-title-layer'),
      caption: document.getElementById('s1-caption'),
    },
    2: {
      el: document.getElementById('scene-2'),
      scene: document.getElementById('s2-scene'),
      mid: document.getElementById('s2-mid'),
      near: document.getElementById('s2-near'),
      copy: document.getElementById('copy-2'),
    },
    3: {
      el: document.getElementById('scene-3'),
      scene: document.getElementById('s3-scene'),
      mid: document.getElementById('s3-mid'),
      near: document.getElementById('s3-near'),
      copy: document.getElementById('copy-3'),
    },
    4: {
      el: document.getElementById('scene-4'),
      scene: document.getElementById('s4-scene'),
      mid: document.getElementById('s4-mid'),
      near: document.getElementById('s4-near'),
      copy: document.getElementById('copy-4'),
    },
    5: {
      el: document.getElementById('scene-5'),
      scene: document.getElementById('s5-scene'),
      mid: document.getElementById('s5-mid'),
      near: document.getElementById('s5-near'),
      copy: document.getElementById('copy-5'),
    },
  };

  const wipes = {
    w1: document.getElementById('wipe-1'),
    w2: document.getElementById('wipe-2'),
    w3L: document.getElementById('wipe-3-left'),
    w3R: document.getElementById('wipe-3-right'),
    w4: document.getElementById('wipe-4'),
  };

  // Pointer parallax state (fine pointer only, disabled in screenshot/reducedMotion)
  let targetPtrX = 0;
  let targetPtrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;

  let currentP = PARAM_P ?? 0;
  let targetP = currentP;
  let rafId = null;

  function setLayerVisible(el, visible) {
    if (!el) return;
    if (visible) {
      el.style.visibility = 'visible';
      el.style.willChange = 'transform';
    } else {
      el.style.visibility = 'hidden';
      el.style.willChange = 'auto';
      el.style.filter = 'none';
    }
  }

  function setSceneActive(sceneObj, active, clipPath = 'none', interactive = false) {
    sceneObj.el.classList.toggle('is-active', active);
    sceneObj.el.classList.toggle('is-interactive', active && interactive);
    sceneObj.el.style.clipPath = active ? clipPath : 'none';
    if (!active) {
      setLayerVisible(sceneObj.scene, false);
      setLayerVisible(sceneObj.mid, false);
      setLayerVisible(sceneObj.near, false);
      if (sceneObj.copy) {
        sceneObj.copy.style.opacity = '0';
        sceneObj.copy.style.visibility = 'hidden';
        sceneObj.copy.classList.remove('is-interactive');
      }
    }
  }

  function setCopyBlock(el, opacity, tyPx, centered = false, interactive = false) {
    if (!el) return;
    const vis = opacity > 0.01;
    el.style.visibility = vis ? 'visible' : 'hidden';
    el.style.opacity = String(opacity.toFixed(4));
    el.style.transform = centered
      ? `translate3d(-50%, ${tyPx.toFixed(2)}px, 0)`
      : `translate3d(0, ${tyPx.toFixed(2)}px, 0)`;
    el.classList.toggle('is-interactive', vis && interactive && opacity > 0.5);
  }

  function updateCornerChrome(p) {
    const show = p >= 0.08;
    chrome.classList.toggle('is-visible', show);
    chrome.setAttribute('aria-hidden', show ? 'false' : 'true');
    if (show) {
      chrome.removeAttribute('inert');
    } else {
      chrome.setAttribute('inert', '');
    }

    // Match top corner ink polarity to the active scene's top strip
    let theme = 'dark-ink';
    if (p >= T.t4[1] - 0.005) {
      theme = 'light-ink'; // Scene 5 dark charcoal interior wall
    } else if (p >= T.t3[0] + (T.t3[1] - T.t3[0]) * 0.5) {
      theme = 'dark-ink'; // Scene 4 bright pale winter sky
    } else if (p >= T.t2[1] - 0.005) {
      theme = 'light-ink'; // Scene 3 dark timber workshop
    } else {
      theme = 'dark-ink'; // Scene 1/2 pale morning mist
    }
    chrome.setAttribute('data-theme', theme);
  }

  /**
   * Pure reversible render of all 5 scenes + 4 physical transitions for scroll p in [0, 1]
   */
  function renderAt(p, px, py) {
    const reduced = isReducedMotion();
    const m = reduced ? 0 : 1; // motion scalar (keeps state cuts clean under reduced motion)
    const ptrX = reduced || IS_SCREENSHOT || COARSE_POINTER_QUERY.matches ? 0 : px;
    const ptrY = reduced || IS_SCREENSHOT || COARSE_POINTER_QUERY.matches ? 0 : py;

    updateCornerChrome(p);

    // Reset wipes by default
    setLayerVisible(wipes.w1, false);
    setLayerVisible(wipes.w2, false);
    setLayerVisible(wipes.w3L, false);
    setLayerVisible(wipes.w3R, false);
    setLayerVisible(wipes.w4, false);

    // Compute strict scene visibility (zero pre-activation padding before transitions!)
    const t1 = norm(p, T.t1[0], T.t1[1]);
    const t2 = norm(p, T.t2[0], T.t2[1]);
    const t3 = norm(p, T.t3[0], T.t3[1]);
    const t4 = norm(p, T.t4[0], T.t4[1]);

    const s1Active = p < T.t1[1];
    const s2Active = p >= T.t1[0] && p < T.t2[1];
    const s3Active = p >= T.t2[0] && p < T.t3[0] + (T.t3[1] - T.t3[0]) * 0.5;
    const s4Active = p >= T.t3[0] + (T.t3[1] - T.t3[0]) * 0.5 && p < T.t4[1];
    const s5Active = p >= T.t4[0];

    // ------------------------------------------------------------------
    // SCENE 1: Opening Cover (p in [0, 0.21))
    // ------------------------------------------------------------------
    if (s1Active) {
      const sp = norm(p, 0.0, T.t1[1]);
      setSceneActive(scenes[1], true, 'none', false);
      setLayerVisible(scenes[1].scene, true);
      setLayerVisible(scenes[1].mid, true);
      // Keep active textures <= 6 during T1 wipe by culling s1-near once it clears right
      const showS1Near = p < T.t1[0] + (T.t1[1] - T.t1[0]) * 0.35;
      setLayerVisible(scenes[1].near, showS1Near);

      const s1Scale = lerp(1.06, 1.13, sp * m);
      const s1Tx = lerp(0, -1.8, sp * m) + ptrX * 0.9;
      const s1Ty = lerp(0, -1.2, sp * m) + ptrY * 0.6;
      scenes[1].scene.style.transform = `translate3d(${s1Tx}%, ${s1Ty}%, 0) scale(${s1Scale})`;

      // Monumental cover title sandwiched between s1-scene and s1-mid
      const titleFade = 1 - smoothstep(norm(p, 0.04, 0.13));
      const titleTy = lerp(0, -9, smoothstep(norm(p, 0.0, 0.14)) * m) + ptrY * 0.35;
      const titleTx = ptrX * 0.4;
      scenes[1].title.style.visibility = titleFade > 0.01 ? 'visible' : 'hidden';
      scenes[1].title.style.opacity = titleFade.toFixed(4);
      scenes[1].title.style.transform = `translate3d(${titleTx}%, ${titleTy}%, 0)`;

      const capFade = 1 - smoothstep(norm(p, 0.03, 0.11));
      const capTy = lerp(0, -18, smoothstep(norm(p, 0.0, 0.12)) * m);
      scenes[1].caption.style.visibility = capFade > 0.01 ? 'visible' : 'hidden';
      scenes[1].caption.style.opacity = capFade.toFixed(4);
      scenes[1].caption.style.transform = `translate3d(-50%, ${capTy}px, 0)`;

      // s1-mid: bottom-anchored terrace ridge (asymmetric edge-clamp: allow +ty downward/outward)
      const midScale = lerp(1.06, 1.18, sp * m);
      const midTx = lerp(0, -3.5, sp * m) - ptrX * 1.4;
      const midTy = Math.max(0, lerp(2.0, 8.5, sp * m) - ptrY * 1.0);
      scenes[1].mid.style.transform = `translate3d(${midTx}%, ${midTy}%, 0) scale(${midScale})`;

      // s1-near: top-right anchored cypress eave & bamboo (tucked cleanly outward so subtitle stays 100% open)
      if (showS1Near) {
        const nearScale = lerp(1.06, 1.24, sp * m);
        const nearTx = Math.max(9.5, lerp(9.5, 24, sp * m) - ptrX * 2.5);
        const nearTy = Math.min(0, lerp(-1.5, -8, sp * m) - ptrY * 1.6);
        scenes[1].near.style.transform = `translate3d(${nearTx}%, ${nearTy}%, 0) scale(${nearScale})`;
      }
    } else {
      setSceneActive(scenes[1], false);
      scenes[1].title.style.visibility = 'hidden';
      scenes[1].caption.style.visibility = 'hidden';
    }

    // ------------------------------------------------------------------
    // TRANSITION 1 (0.14 -> 0.21): Lateral Cypress Pillar Right -> Left
    // ------------------------------------------------------------------
    let s2Clip = 'none';
    if (p >= T.t1[0] && p < T.t1[1]) {
      const e = reduced ? (t1 < 0.5 ? 0 : 1) : smoothstep(t1);
      if (!reduced) {
        setLayerVisible(wipes.w1, true);
        // Pillar centered at 50% width in asset; moves from +68% (offscreen right) to -68% (offscreen left)
        const wTx = lerp(68, -68, e);
        wipes.w1.style.transform = `translate3d(${wTx}%, 0, 0) scale(1.06)`;
        // Lock incoming Scene 2 reveal edge strictly at center spine (50% + wTx)
        const revealLeft = clamp(50 + wTx, 0, 100);
        s2Clip = `inset(0 0 0 ${revealLeft.toFixed(3)}%)`;
      } else {
        s2Clip = e >= 0.5 ? 'none' : 'inset(0 0 0 100%)';
      }
    }

    // ------------------------------------------------------------------
    // SCENE 2: Terroir & Altitude (p in [0.14, 0.43))
    // ------------------------------------------------------------------
    if (s2Active) {
      const sp = norm(p, T.t1[1], T.t2[0]);
      setSceneActive(scenes[2], true, s2Clip, false);
      setLayerVisible(scenes[2].scene, true);
      setLayerVisible(scenes[2].mid, true);
      const showS2Near = p >= T.t1[0] + (T.t1[1] - T.t1[0]) * 0.45 && p < T.t2[0] + (T.t2[1] - T.t2[0]) * 0.45;
      setLayerVisible(scenes[2].near, showS2Near);

      const s2Scale = lerp(1.08, 1.14, sp * m);
      const s2Tx = lerp(1.5, -2.0, sp * m) + ptrX * 0.85;
      const s2Ty = lerp(0, -1.5, sp * m) + ptrY * 0.55;
      scenes[2].scene.style.transform = `translate3d(${s2Tx}%, ${s2Ty}%, 0) scale(${s2Scale})`;

      // s2-mid: bottom-right bamboo basket (clamp inward, allow outward +tx/+ty)
      const midTx = Math.max(0, lerp(2.0, 8.5, sp * m) - ptrX * 1.5);
      const midTy = Math.max(0, lerp(1.5, 6.0, sp * m) - ptrY * 1.1);
      scenes[2].mid.style.transform = `translate3d(${midTx}%, ${midTy}%, 0) scale(${lerp(1.05, 1.12, sp * m)})`;

      // s2-near: far-right tea shoots (allow +tx outward right)
      if (showS2Near) {
        const nearTx = Math.max(0, lerp(1.5, 14.0, sp * m) - ptrX * 2.4);
        const nearTy = lerp(0, -3.5, sp * m) - ptrY * 1.4;
        scenes[2].near.style.transform = `translate3d(${nearTx}%, ${nearTy}%, 0) scale(${lerp(1.06, 1.18, sp * m)})`;
      }

      // Copy 2 fades in cleanly once T1 finishes, exits cleanly before T2
      const cIn = smoothstep(norm(p, T.t1[1] - 0.005, T.t1[1] + 0.03));
      const cOut = 1 - smoothstep(norm(p, T.t2[0] - 0.025, T.t2[0]));
      const cOp = reduced ? (p >= T.t1[1] && p < T.t2[0] ? 1 : 0) : cIn * cOut;
      const cTy = lerp(14, -10, sp * m);
      setCopyBlock(scenes[2].copy, cOp, cTy, false, false);
    } else {
      setSceneActive(scenes[2], false);
    }

    // ------------------------------------------------------------------
    // TRANSITION 2 (0.36 -> 0.43): Vertical Timber Ledge Bottom -> Top
    // ------------------------------------------------------------------
    let s3Clip = 'none';
    if (p >= T.t2[0] && p < T.t2[1]) {
      const e = reduced ? (t2 < 0.5 ? 0 : 1) : smoothstep(t2);
      if (!reduced) {
        setLayerVisible(wipes.w2, true);
        // Horizontal ledge centered at 50% height; sweeps +68% (below) -> -68% (above)
        const wTy = lerp(68, -68, e);
        wipes.w2.style.transform = `translate3d(0, ${wTy}%, 0) scale(1.06)`;
        const revealTop = clamp(50 + wTy, 0, 100);
        s3Clip = `inset(${revealTop.toFixed(3)}% 0 0 0)`;
      } else {
        s3Clip = e >= 0.5 ? 'none' : 'inset(100% 0 0 0)';
      }
    }

    // ------------------------------------------------------------------
    // SCENE 3: Craftsmanship Workshop (p in [0.36, 0.615))
    // ------------------------------------------------------------------
    if (s3Active) {
      const sp = norm(p, T.t2[1], T.t3[0]);
      setSceneActive(scenes[3], true, s3Clip, false);
      setLayerVisible(scenes[3].scene, true);
      setLayerVisible(scenes[3].mid, true);
      const showS3Near = p >= T.t2[0] + (T.t2[1] - T.t2[0]) * 0.45 && p < T.t3[0] + (T.t3[1] - T.t3[0]) * 0.45;
      setLayerVisible(scenes[3].near, showS3Near);

      const s3Scale = lerp(1.07, 1.13, sp * m);
      const s3Tx = lerp(-1.4, 1.6, sp * m) + ptrX * 0.8;
      const s3Ty = lerp(0.8, -1.2, sp * m) + ptrY * 0.5;
      scenes[3].scene.style.transform = `translate3d(${s3Tx}%, ${s3Ty}%, 0) scale(${s3Scale})`;

      // s3-mid: bottom-right bamboo roasting basket (grounded off bottom edge with +7%..+11.5% ty)
      const midTx = Math.max(0, lerp(1.0, 5.5, sp * m) - ptrX * 1.4);
      const midTy = Math.max(7.0, lerp(7.0, 11.5, sp * m) - ptrY * 1.0);
      scenes[3].mid.style.transform = `translate3d(${midTx}%, ${midTy}%, 0) scale(${lerp(1.05, 1.12, sp * m)})`;

      // s3-near: far-left cypress doorframe (allow -tx left)
      if (showS3Near) {
        const nearTx = Math.min(0, lerp(-1.5, -13.0, sp * m) - ptrX * 2.4);
        const nearTy = lerp(0, -2.5, sp * m) - ptrY * 1.3;
        scenes[3].near.style.transform = `translate3d(${nearTx}%, ${nearTy}%, 0) scale(${lerp(1.06, 1.18, sp * m)})`;
      }

      const cIn = smoothstep(norm(p, T.t2[1] - 0.005, T.t2[1] + 0.03));
      const cOut = 1 - smoothstep(norm(p, T.t3[0] - 0.025, T.t3[0]));
      const cOp = reduced ? (p >= T.t2[1] && p < T.t3[0] ? 1 : 0) : cIn * cOut;
      const cTy = lerp(14, -10, sp * m);
      setCopyBlock(scenes[3].copy, cOp, cTy, false, false);
    } else {
      setSceneActive(scenes[3], false);
    }

    // ------------------------------------------------------------------
    // TRANSITION 3 (0.58 -> 0.65): Symmetrical Parting Shoji Wood Doors
    // ------------------------------------------------------------------
    if (p >= T.t3[0] && p < T.t3[1] && !reduced) {
      setLayerVisible(wipes.w3L, true);
      setLayerVisible(wipes.w3R, true);
      let closeAmt = 0;
      if (t3 < 0.45) {
        closeAmt = smoothstep(t3 / 0.45);
      } else if (t3 <= 0.55) {
        closeAmt = 1; // Fully closed seam during Scene 3 -> Scene 4 swap at t3 = 0.50
      } else {
        closeAmt = 1 - smoothstep((t3 - 0.55) / 0.45);
      }
      // Left door covers x = 0..50% at tx = 0; moves -56% (offscreen) <-> +1.5% (tight center overlap)
      const txL = lerp(-56, 1.5, closeAmt);
      const txR = lerp(56, -1.5, closeAmt);
      wipes.w3L.style.transform = `translate3d(${txL}%, 0, 0) scale(1.04)`;
      wipes.w3R.style.transform = `translate3d(${txR}%, 0, 0) scale(1.04)`;
    }

    // ------------------------------------------------------------------
    // SCENE 4: Winter Harvest & Winter Sprout (p in [0.615, 0.87))
    // ------------------------------------------------------------------
    if (s4Active) {
      const sp = norm(p, T.t3[1], T.t4[0]);
      setSceneActive(scenes[4], true, 'none', false);
      setLayerVisible(scenes[4].scene, true);
      setLayerVisible(scenes[4].mid, true);
      const showS4Near = p >= T.t3[1] - 0.01 && p < T.t4[0] + (T.t4[1] - T.t4[0]) * 0.4;
      setLayerVisible(scenes[4].near, showS4Near);

      const s4Scale = lerp(1.07, 1.13, sp * m);
      const s4Tx = lerp(1.2, -1.8, sp * m) + ptrX * 0.8;
      const s4Ty = lerp(-0.5, -2.0, sp * m) + ptrY * 0.5;
      scenes[4].scene.style.transform = `translate3d(${s4Tx}%, ${s4Ty}%, 0) scale(${s4Scale})`;

      // s4-mid: bottom-left winter tea terrace stone wall (allow -tx left, +ty down)
      const midTx = Math.min(0, lerp(-1.5, -7.5, sp * m) - ptrX * 1.4);
      const midTy = Math.max(0, lerp(1.5, 6.0, sp * m) - ptrY * 1.0);
      scenes[4].mid.style.transform = `translate3d(${midTx}%, ${midTy}%, 0) scale(${lerp(1.05, 1.12, sp * m)})`;

      // s4-near: far-right highland cypress branch (allow +tx right)
      if (showS4Near) {
        const nearTx = Math.max(0, lerp(1.5, 13.5, sp * m) - ptrX * 2.4);
        const nearTy = lerp(0, -3.0, sp * m) - ptrY * 1.4;
        scenes[4].near.style.transform = `translate3d(${nearTx}%, ${nearTy}%, 0) scale(${lerp(1.06, 1.18, sp * m)})`;
      }

      const cIn = smoothstep(norm(p, T.t3[1] - 0.005, T.t3[1] + 0.03));
      const cOut = 1 - smoothstep(norm(p, T.t4[0] - 0.025, T.t4[0]));
      const cOp = reduced ? (p >= T.t3[1] && p < T.t4[0] ? 1 : 0) : cIn * cOut;
      const cTy = lerp(14, -10, sp * m);
      const isMobile = window.innerWidth <= 768;
      setCopyBlock(scenes[4].copy, cOp, cTy, !isMobile, false);
    } else {
      setSceneActive(scenes[4], false);
    }

    // ------------------------------------------------------------------
    // TRANSITION 4 (0.80 -> 0.87): Lateral Slate Pier Right -> Left
    // ------------------------------------------------------------------
    let s5Clip = 'none';
    if (p >= T.t4[0] && p < T.t4[1]) {
      const e = reduced ? (t4 < 0.5 ? 0 : 1) : smoothstep(t4);
      if (!reduced) {
        setLayerVisible(wipes.w4, true);
        const wTx = lerp(68, -68, e);
        wipes.w4.style.transform = `translate3d(${wTx}%, 0, 0) scale(1.06)`;
        const revealLeft = clamp(50 + wTx, 0, 100);
        s5Clip = `inset(0 0 0 ${revealLeft.toFixed(3)}%)`;
      } else {
        s5Clip = e >= 0.5 ? 'none' : 'inset(0 0 0 100%)';
      }
    }

    // ------------------------------------------------------------------
    // SCENE 5: Closing Finale — Tea House Interior (p in [0.80, 1.00])
    // ------------------------------------------------------------------
    if (s5Active) {
      const sp = norm(p, T.t4[1], 1.0);
      const interactive = p >= T.t4[1];
      setSceneActive(scenes[5], true, s5Clip, interactive);
      setLayerVisible(scenes[5].scene, true);
      setLayerVisible(scenes[5].mid, true);
      const showS5Near = p >= T.t4[0] + (T.t4[1] - T.t4[0]) * 0.45;
      setLayerVisible(scenes[5].near, showS5Near);

      const s5Scale = lerp(1.08, 1.12, sp * m);
      const s5Tx = lerp(1.5, -1.2, sp * m) + ptrX * 0.75;
      const s5Ty = lerp(0.5, -0.8, sp * m) + ptrY * 0.45;
      scenes[5].scene.style.transform = `translate3d(${s5Tx}%, ${s5Ty}%, 0) scale(${s5Scale})`;

      // s5-mid: bottom-right tea table, cast-iron kettle & gift canister (allow +tx right, +ty down)
      const midTx = Math.max(0, lerp(1.5, 6.0, sp * m) - ptrX * 1.3);
      const midTy = Math.max(0, lerp(1.5, 5.0, sp * m) - ptrY * 0.9);
      scenes[5].mid.style.transform = `translate3d(${midTx}%, ${midTy}%, 0) scale(${lerp(1.04, 1.10, sp * m)})`;

      // s5-near: top-right & far-right linen curtain / beam (allow +tx right, -ty up)
      if (showS5Near) {
        const nearTx = Math.max(0, lerp(1.5, 11.0, sp * m) - ptrX * 2.2);
        const nearTy = Math.min(0, lerp(-1.0, -5.0, sp * m) - ptrY * 1.3);
        scenes[5].near.style.transform = `translate3d(${nearTx}%, ${nearTy}%, 0) scale(${lerp(1.05, 1.15, sp * m)})`;
      }

      const cIn = smoothstep(norm(p, T.t4[1] - 0.005, T.t4[1] + 0.03));
      const cOp = reduced ? (p >= T.t4[1] ? 1 : 0) : cIn;
      const cTy = lerp(14, 0, smoothstep(sp) * m);
      setCopyBlock(scenes[5].copy, cOp, cTy, false, true);
    } else {
      setSceneActive(scenes[5], false);
    }
  }

  function getScrollProgress() {
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  function tick() {
    if (IS_SCREENSHOT) {
      renderAt(currentP, 0, 0);
      rafId = null;
      return;
    }

    const diff = targetP - currentP;
    if (Math.abs(diff) > 0.0001) {
      currentP = isReducedMotion() ? targetP : currentP + diff * 0.16;
    } else {
      currentP = targetP;
    }

    smoothPtrX += (targetPtrX - smoothPtrX) * 0.08;
    smoothPtrY += (targetPtrY - smoothPtrY) * 0.08;

    renderAt(currentP, smoothPtrX, smoothPtrY);

    if (
      Math.abs(targetP - currentP) > 0.0001 ||
      Math.abs(targetPtrX - smoothPtrX) > 0.002 ||
      Math.abs(targetPtrY - smoothPtrY) > 0.002
    ) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function requestTick() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  // Wait for an array of <img> elements strictly via complete + naturalWidth + load/error + timeout
  function waitForImages(imgs, timeoutMs = 6000) {
    return new Promise((resolve) => {
      const pending = imgs.filter((img) => img && !(img.complete && img.naturalWidth > 0));
      if (pending.length === 0) {
        resolve();
        return;
      }
      let remaining = pending.length;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs);
      const onSettle = () => {
        remaining -= 1;
        if (remaining <= 0) {
          clearTimeout(timer);
          finish();
        }
      };
      for (const img of pending) {
        img.addEventListener('load', onSettle, { once: true });
        img.addEventListener('error', onSettle, { once: true });
      }
    });
  }

  function warmDecodeOffscreenImages() {
    const allImgs = Array.from(document.querySelectorAll('#stage img'));
    for (const img of allImgs) {
      if (img.decode) {
        img.decode().catch(() => {});
      }
    }
  }

  // Interactive Dialogs & Forms
  function setupDialogs() {
    const openers = document.querySelectorAll('[data-open-dialog]');
    for (const btn of openers) {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-dialog');
        const dlg = document.getElementById(id);
        if (dlg && typeof dlg.showModal === 'function') {
          dlg.showModal();
        }
      });
    }

    const closers = document.querySelectorAll('[data-close-dialog]');
    for (const btn of closers) {
      btn.addEventListener('click', () => {
        const dlg = btn.closest('dialog');
        if (dlg) dlg.close();
      });
    }

    for (const dlg of document.querySelectorAll('dialog.tea-dialog')) {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    }

    // Booking Form
    const bookingForm = document.getElementById('booking-form');
    const bookingConfirm = document.getElementById('booking-confirm');
    const bookingConfirmText = document.getElementById('booking-confirm-text');
    const bookingReset = document.getElementById('booking-reset');

    const dateInput = bookingForm?.querySelector('input[name="visitDate"]');
    if (dateInput && !dateInput.value) {
      const d = new Date(Date.now() + 3 * 86400_000);
      dateInput.value = d.toISOString().slice(0, 10);
    }

    bookingForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(bookingForm);
      const ref = `WJ-${String(Math.floor(100000 + Math.random() * 900000))}`;
      bookingConfirmText.textContent =
        `預約編號：${ref}\n` +
        `貴賓：${fd.get('guestName')}（${fd.get('phone')}）\n` +
        `時段：${fd.get('visitDate')} ${fd.get('timeSlot')} · ${fd.get('partySize')}\n` +
        `品飲主題：${fd.get('focus')}\n\n` +
        `期待於霧階茶室與您共享一杯山頭清氣。`;
      bookingForm.hidden = true;
      bookingConfirm.hidden = false;
    });

    bookingReset?.addEventListener('click', () => {
      bookingConfirm.hidden = true;
      bookingForm.hidden = false;
    });

    // Shop Form + Stepper Cart
    const shopForm = document.getElementById('shop-form');
    const shopConfirm = document.getElementById('shop-confirm');
    const shopConfirmText = document.getElementById('shop-confirm-text');
    const shopReset = document.getElementById('shop-reset');
    const subtotalEl = document.getElementById('shop-subtotal');
    const shippingEl = document.getElementById('shop-shipping');
    const totalEl = document.getElementById('shop-total');
    const shopSubmit = document.getElementById('shop-submit');

    function recalcCart() {
      let subtotal = 0;
      const items = [];
      for (const row of document.querySelectorAll('.product-row')) {
        const qty = parseInt(row.querySelector('[data-qty]').textContent || '0', 10) || 0;
        const price = parseInt(row.getAttribute('data-price') || '0', 10) || 0;
        const name = row.getAttribute('data-name') || '';
        if (qty > 0) {
          subtotal += qty * price;
          items.push(`${name} x ${qty}`);
        }
      }
      const shipping = subtotal === 0 || subtotal >= 2000 ? 0 : 120;
      const total = subtotal + shipping;
      subtotalEl.textContent = `NT$ ${subtotal.toLocaleString('en-US')}`;
      shippingEl.textContent = shipping === 0 ? '免運費' : `NT$ ${shipping}`;
      totalEl.textContent = `NT$ ${total.toLocaleString('en-US')}`;
      if (shopSubmit) shopSubmit.disabled = subtotal === 0;
      return { subtotal, shipping, total, items };
    }

    for (const row of document.querySelectorAll('.product-row')) {
      const qtyEl = row.querySelector('[data-qty]');
      for (const btn of row.querySelectorAll('.step-btn')) {
        btn.addEventListener('click', () => {
          const delta = parseInt(btn.getAttribute('data-step') || '0', 10);
          const cur = parseInt(qtyEl.textContent || '0', 10) || 0;
          qtyEl.textContent = String(clamp(cur + delta, 0, 20));
          recalcCart();
        });
      }
    }
    recalcCart();

    shopForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const cart = recalcCart();
      if (cart.subtotal === 0) return;
      const fd = new FormData(shopForm);
      const ref = `WJG-${String(Math.floor(100000 + Math.random() * 900000))}`;
      shopConfirmText.textContent =
        `模擬訂單編號：${ref}\n` +
        `收件人：${fd.get('recipient')}（${fd.get('email')}）\n` +
        `寄送地址：${fd.get('address')}\n` +
        `訂購明細：\n- ${cart.items.join('\n- ')}\n` +
        `應付總計：NT$ ${cart.total.toLocaleString('en-US')}`;
      shopForm.hidden = true;
      shopConfirm.hidden = false;
    });

    shopReset?.addEventListener('click', () => {
      shopConfirm.hidden = true;
      shopForm.hidden = false;
    });
  }

  // Boot sequence
  async function boot() {
    setupDialogs();

    brandHome?.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' });
    });

    if (IS_SCREENSHOT) {
      currentP = PARAM_P ?? 0;
      targetP = currentP;
      renderAt(currentP, 0, 0);

      // Wait for all currently visible images + fonts, hide loader with display:none, then signal ready
      const visibleImgs = Array.from(document.querySelectorAll('#stage img')).filter((img) => {
        const cs = getComputedStyle(img);
        return cs.visibility !== 'hidden' && cs.display !== 'none';
      });
      await Promise.all([
        waitForImages(visibleImgs, 8000),
        document.fonts ? document.fonts.ready : Promise.resolve(),
      ]);
      if (loader) loader.style.display = 'none';
      renderAt(currentP, 0, 0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
      return;
    }

    // Interactive mode
    if (PARAM_P !== null) {
      const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
      window.scrollTo(0, Math.round(PARAM_P * maxScroll));
      currentP = PARAM_P;
      targetP = PARAM_P;
    } else {
      currentP = getScrollProgress();
      targetP = currentP;
    }

    renderAt(currentP, 0, 0);

    // Gate boot loader strictly on Beat-0 visible images
    const beat0Imgs = [scenes[1].scene, scenes[1].mid, scenes[1].near];
    await waitForImages(beat0Imgs, 4500);
    if (loader) loader.classList.add('is-ready');

    // Warm-decode offscreen 4K layers asynchronously after Beat 0 boots
    setTimeout(warmDecodeOffscreenImages, 150);

    window.addEventListener(
      'scroll',
      () => {
        targetP = getScrollProgress();
        requestTick();
      },
      { passive: true }
    );

    window.addEventListener('resize', () => {
      targetP = getScrollProgress();
      requestTick();
    });

    if (!COARSE_POINTER_QUERY.matches) {
      window.addEventListener(
        'pointermove',
        (e) => {
          if (isReducedMotion()) return;
          targetPtrX = (e.clientX / window.innerWidth - 0.5) * 2;
          targetPtrY = (e.clientY / window.innerHeight - 0.5) * 2;
          requestTick();
        },
        { passive: true }
      );
    }

    REDUCED_MOTION_QUERY.addEventListener?.('change', () => {
      renderAt(currentP, 0, 0);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
