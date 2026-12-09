(function () {
  'use strict';

  /* ===========================
     1. Scrolled Header State & Mobile Drawer
     =========================== */
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  function updateHeaderState() {
    if (!header) return;
    const scrolled = window.scrollY > 40 || (mobileMenu && !mobileMenu.hidden);
    header.classList.toggle('is-scrolled', scrolled);
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', function () {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      mobileMenu.hidden = expanded;
      updateHeaderState();
    });

    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.hidden = true;
        updateHeaderState();
      });
    });
  }

  /* ===========================
     2. Signature Tea Collection Tabs
     All factual parameters strictly match research-report.md
     =========================== */
  const TEA_DATA = {
    'high-mountain': {
      name: '清香高山烏龍',
      category: '清香型球形烏龍茶・青心烏龍',
      summary:
        '嚴選大阿里山與臺中和平梨山系海拔 1,000 公尺以上茶菁，保留原始花香與清鮮山頭氣，茶湯蜜綠透亮、入口甘醇滑軟。',
      origin:
        '大阿里山（平均 1,000 至 1,500 公尺）及臺中和平梨山標章區（1,450 至 2,500 公尺）',
      process:
        '輕度發酵 8% 至 25%，經 60 至 65℃ 熱團揉成球，不焙火或輕焙火定香',
      aroma:
        '蜜綠或蜜黃茶湯，散發蘭花、玉蘭花香與蔗糖甜香，尾韻帶淡雅果香',
      season:
        '大阿里山春茶 4 月上中旬至 5 月上旬，冬茶為霜降後至小雪；梨山部分區段一年僅採 2 至 3 次',
      image: 'assets/tea-high-mountain.jpg',
      alt: '深翠緊結球形高山烏龍茶乾與白瓷杯中蜜綠茶湯',
      targetGift: 'lishan-reserve',
      sensory: [
        { label: '餘韻感', score: 84 },
        { label: '濃稠度', score: 78 },
        { label: '滑順度', score: 90 },
        { label: '細緻度', score: 92 },
        { label: '純淨度', score: 94 }
      ]
    },
    roasted: {
      name: '中焙焙火烏龍',
      category: '焙香型球形烏龍茶・青心烏龍',
      summary:
        '取自南投中部山區青心烏龍茶菁，依循凍頂烏龍焙香工藝細火慢焙，引出溫潤焙火甜香與厚實喉韻，久泡依舊圓潤。',
      origin:
        '南投中部中高海拔山區茶園，以葉肉肥厚、富彈性之青心烏龍為主',
      process:
        '中度發酵 25% 至 30% 搭配中焙火定韻，乾燥含水率嚴控於 5% 以下以利安定陳放',
      aroma:
        '金黃明亮茶湯，具清晰焙火香、熟果香與焦糖甜香，茶湯醇厚飽滿',
      season:
        '以春、冬二季茶菁為基底，焙後靜置回潤再分裝供應，適合午後與微涼山候品飲',
      image: 'assets/tea-roasted.jpg',
      alt: '深褐光澤球形焙火烏龍茶乾與手工陶杯中金黃琥珀色茶湯',
      targetGift: 'wujie-duo',
      sensory: [
        { label: '餘韻感', score: 94 },
        { label: '濃稠度', score: 90 },
        { label: '滑順度', score: 86 },
        { label: '細緻度', score: 82 },
        { label: '純淨度', score: 88 }
      ]
    },
    dongpian: {
      name: '暖冬限定冬片',
      category: '清香型冬片仔・季節限量',
      summary:
        '冬茶採收後茶樹原應低溫休眠，偶逢暖冬回溫才萌發之極少數新芽。芽葉生長緩慢，苦澀度低而格外甘甜清雅。',
      origin:
        '多見於台灣中低至中海拔山區茶園，產量隨每年冬季回溫幅度浮動',
      process:
        '輕度發酵 8% 至 25% 與低溫乾燥定香，含水率嚴控於 5% 以下保留清鮮芽韻',
      aroma:
        '茶湯清透蜜綠，淡雅花香與清甜甘醇感顯著，入口柔滑無明顯澀感',
      season:
        '採收期集中於 12 月底至隔年 1 月，屬可遇不可求的冬季微氣候茶作',
      image: 'assets/tea-dongpian.jpg',
      alt: '淡翠色球形冬片烏龍茶乾與白瓷蓋碗中清透蜜綠茶湯',
      targetGift: 'winter-sprout',
      sensory: [
        { label: '餘韻感', score: 80 },
        { label: '濃稠度', score: 74 },
        { label: '滑順度', score: 92 },
        { label: '細緻度', score: 90 },
        { label: '純淨度', score: 96 }
      ]
    }
  };

  const teaTabs = document.querySelectorAll('[data-tea]');
  const teaPanel = document.getElementById('panel-tea-detail');
  const teaImage = document.getElementById('tea-image');
  const teaName = document.getElementById('tea-name');
  const teaCategory = document.getElementById('tea-category');
  const teaSummary = document.getElementById('tea-summary');
  const specOrigin = document.getElementById('spec-origin');
  const specProcess = document.getElementById('spec-process');
  const specAroma = document.getElementById('spec-aroma');
  const specSeason = document.getElementById('spec-season');
  const sensoryGrid = document.getElementById('sensory-grid');
  const teaGiftLink = document.getElementById('tea-gift-link');

  function renderTea(key) {
    const item = TEA_DATA[key];
    if (!item) return;

    teaTabs.forEach(function (tab) {
      const isSelected = tab.dataset.tea === key;
      tab.setAttribute('aria-selected', String(isSelected));
      if (isSelected && teaPanel) {
        teaPanel.setAttribute('aria-labelledby', tab.id);
      }
    });

    if (teaImage) {
      teaImage.src = item.image;
      teaImage.alt = item.alt;
    }
    if (teaName) teaName.textContent = item.name;
    if (teaCategory) teaCategory.textContent = item.category;
    if (teaSummary) teaSummary.textContent = item.summary;
    if (specOrigin) specOrigin.textContent = item.origin;
    if (specProcess) specProcess.textContent = item.process;
    if (specAroma) specAroma.textContent = item.aroma;
    if (specSeason) specSeason.textContent = item.season;
    if (teaGiftLink) teaGiftLink.dataset.targetGift = item.targetGift;

    if (sensoryGrid) {
      sensoryGrid.innerHTML = item.sensory
        .map(function (s) {
          return (
            '<div class="sensory-item">' +
            '<span class="sensory-label">' + s.label + '</span>' +
            '<div class="sensory-bar" aria-hidden="true"><span style="width: ' + s.score + '%"></span></div>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  teaTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      renderTea(tab.dataset.tea);
    });
  });

  if (teaGiftLink) {
    teaGiftLink.addEventListener('click', function () {
      const targetSku = teaGiftLink.dataset.targetGift;
      const radio = document.querySelector('input[name="gift-sku"][value="' + targetSku + '"]');
      if (radio) {
        radio.checked = true;
        updateGiftTotal();
      }
    });
  }

  /* ===========================
     3. Interactive Elevation Terroir Stage
     =========================== */
  const TERROIR_DATA = {
    alishan: {
      title: '大阿里山茶區（嘉義梅山、竹崎、番路、阿里山四鄉）',
      desc:
        '茶園分布於台 18 線沿線與鄰近梅山四鄉（阿里山國家風景區保護區內並不產茶），平均海拔 1,000 至 1,500 公尺。坡地壤土排水佳，終年雲霧水氣充足、日夜溫差大，主力栽培青心烏龍與臺茶 12 號（金萱）。',
      soil: '北回歸線附近壤土坡地，水氣充沛、雲霧聚散分明',
      harvest:
        '春茶 4 月上中旬至 5 月上旬；冬茶主採於霜降後至小雪（10 月 23 日至 11 月 22 日）。青心烏龍具蘭花與蔗糖甜香，回甘醇和'
    },
    shanlinxi: {
      title: '杉林溪茶區（南投竹山大鞍、鹿谷大崙山高海拔帶）',
      desc:
        '竹山鎮公所杉林溪茶產地標章資格基準為海拔 800 公尺以上，高山茶核心茶園多落於海拔 1,000 公尺以上山段。茶園多由孟宗竹林開墾而成，土壤地力良好，以青心烏龍為主力。',
      soil: '孟宗竹林開墾地，有機資材豐富，山谷午後雲霧籠罩',
      harvest:
        '春茶約 4 月中旬至 5 月中下旬，冬茶約 10 月中下旬至 11 月中下旬，香氣清幽、茶湯醇厚耐泡'
    },
    lishan: {
      title: '臺中和平梨山茶區（梨山里、平等里，海拔 1,450 至 2,500 公尺）',
      desc:
        '臺中市和平區公所產地證明標章涵蓋海拔 1,450 至 2,500 公尺茶園。2024 年臺中市每公頃粗製茶收量僅 607 公斤（遠低於全國平均 1,150 公斤），直接印證高冷茶區慢長與稀缺特性。',
      soil: '砂質片狀礫岩排水極佳，雨季連雨後茶菁含水量仍較低',
      harvest:
        '部分區段一年僅採收 2 至 3 次；春茶延至 5 月下旬至 6 月中旬，冬茶提早於 9 月中下旬至 10 月底完成，水色蜜綠帶黃、清揚帶果香'
    }
  };

  const terroirControls = document.querySelectorAll('[data-terroir]');
  const terroirTitle = document.getElementById('terroir-title');
  const terroirDesc = document.getElementById('terroir-desc');
  const terroirSoil = document.getElementById('terroir-soil');
  const terroirHarvest = document.getElementById('terroir-harvest');

  function selectTerroir(key) {
    const data = TERROIR_DATA[key];
    if (!data) return;

    terroirControls.forEach(function (el) {
      const active = el.dataset.terroir === key;
      if (el.getAttribute('role') === 'tab') {
        el.setAttribute('aria-selected', String(active));
      } else {
        el.classList.toggle('is-active', active);
      }
    });

    if (terroirTitle) terroirTitle.textContent = data.title;
    if (terroirDesc) terroirDesc.textContent = data.desc;
    if (terroirSoil) terroirSoil.textContent = data.soil;
    if (terroirHarvest) terroirHarvest.textContent = data.harvest;
  }

  terroirControls.forEach(function (el) {
    el.addEventListener('click', function () {
      selectTerroir(el.dataset.terroir);
    });
    el.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectTerroir(el.dataset.terroir);
      }
    });
  });

  /* ===========================
     4. Gift Box Order Configurator
     =========================== */
  const giftForm = document.getElementById('gift-form');
  const giftQty = document.getElementById('gift-qty');
  const giftTotal = document.getElementById('gift-total');
  const giftFeedback = document.getElementById('gift-feedback');

  function formatTWD(amount) {
    return 'NT$ ' + Number(amount).toLocaleString('zh-TW');
  }

  function updateGiftTotal() {
    if (!giftForm || !giftQty || !giftTotal) return;
    const selected = giftForm.querySelector('input[name="gift-sku"]:checked');
    if (!selected) return;
    const price = Number(selected.dataset.price || 0);
    const qty = Number(giftQty.value || 1);
    giftTotal.textContent = formatTWD(price * qty);
  }

  if (giftForm) {
    giftForm.querySelectorAll('input[name="gift-sku"]').forEach(function (radio) {
      radio.addEventListener('change', updateGiftTotal);
    });
    if (giftQty) {
      giftQty.addEventListener('change', updateGiftTotal);
    }

    giftForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const buyer = document.getElementById('gift-buyer');
      const contact = document.getElementById('gift-contact');
      const selected = giftForm.querySelector('input[name="gift-sku"]:checked');

      if (!buyer || !contact || !selected || !giftFeedback) return;

      const buyerVal = buyer.value.trim();
      const contactVal = contact.value.trim();

      if (!buyerVal || !contactVal) {
        giftFeedback.hidden = false;
        giftFeedback.classList.add('is-error');
        giftFeedback.textContent = '請完整填寫收件人姓名與聯絡手機或電子信箱，再送出禮盒訂購單。';
        return;
      }

      const qty = Number(giftQty ? giftQty.value : 1);
      const total = Number(selected.dataset.price || 0) * qty;
      giftFeedback.hidden = false;
      giftFeedback.classList.remove('is-error');
      giftFeedback.textContent =
        '已建立模擬訂購單：' +
        buyerVal +
        ' 訂購「' +
        selected.dataset.name +
        '」共 ' +
        qty +
        ' 盒，預估總額 ' +
        formatTWD(total) +
        '。茶室將透過 ' +
        contactVal +
        ' 聯繫出貨事宜（此為虛構品牌前端展示）。';
    });
  }

  /* ===========================
     5. Tasting Reservation Form
     =========================== */
  const resForm = document.getElementById('reservation-form');
  const resDate = document.getElementById('res-date');
  const resFeedback = document.getElementById('reservation-feedback');

  if (resDate) {
    const today = new Date();
    const minDate = new Date(today.getTime() + 86400000);
    const yyyy = minDate.getFullYear();
    const mm = String(minDate.getMonth() + 1).padStart(2, '0');
    const dd = String(minDate.getDate()).padStart(2, '0');
    const formatted = yyyy + '-' + mm + '-' + dd;
    resDate.min = formatted;
    resDate.value = formatted;
  }

  if (resForm) {
    resForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const nameInput = document.getElementById('res-name');
      const phoneInput = document.getElementById('res-phone');
      const slotSelect = document.getElementById('res-slot');
      const guestsSelect = document.getElementById('res-guests');
      const selectedPlan = resForm.querySelector('input[name="tasting-plan"]:checked');

      if (!nameInput || !phoneInput || !resDate || !selectedPlan || !resFeedback) return;

      const nameVal = nameInput.value.trim();
      const phoneVal = phoneInput.value.trim();
      const dateVal = resDate.value;

      if (!nameVal || !phoneVal || !dateVal) {
        resFeedback.hidden = false;
        resFeedback.classList.add('is-error');
        resFeedback.textContent = '請填寫預計日期、預約人姓名與聯絡手機後再送出申請。';
        return;
      }

      const chosenDate = new Date(dateVal + 'T00:00:00');
      const dayOfWeek = chosenDate.getDay();
      if (dayOfWeek === 1 || dayOfWeek === 2) {
        resFeedback.hidden = false;
        resFeedback.classList.add('is-error');
        resFeedback.textContent = '霧階茶室週一與週二為山中製茶與公休日，請改選週三至週日之日期。';
        return;
      }

      resFeedback.hidden = false;
      resFeedback.classList.remove('is-error');
      resFeedback.textContent =
        '已收到預約申請：' +
        nameVal +
        '（' +
        phoneVal +
        '）預約 ' +
        dateVal +
        ' ' +
        (slotSelect ? slotSelect.value : '') +
        '・' +
        (guestsSelect ? guestsSelect.value : '') +
        '，方案為' +
        selectedPlan.dataset.label +
        '。茶師林青禾將儘速確認席次（虛構品牌模擬預約）。';
    });
  }
})();
