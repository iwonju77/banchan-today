/**
 * 飯饌 오늘반찬 (Banchan O-neul Banchan)
 * Main Application JS for Landing Page
 */

// --- Constants & Global State ---
let menuItems = [];
let cart = [];
const SHIPPING_RULES = {
  pickup: { name: '工作室自取', fee: 0, freeThreshold: Infinity },
  taipei_moto: { name: '台北市區機車快遞', fee: 100, freeThreshold: 1000 },
  cold_chain: { name: '黑貓低溫冷鏈宅配', fee: 180, freeThreshold: 1500 }
};

// --- DOM Elements ---
const header = document.getElementById('header');
const menuToggleBtn = document.getElementById('menuToggleBtn');
const navLinks = document.getElementById('navLinks');
const cartToggleBtn = document.getElementById('cartToggleBtn');
const closeDrawerBtn = document.getElementById('closeDrawerBtn');
const orderDrawer = document.getElementById('orderDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const cartItemsList = document.getElementById('cartItemsList');
const cartCount = document.getElementById('cartCount');
const menuGrid = document.getElementById('menuGrid');
const filterBtns = document.querySelectorAll('.filter-btn');

// Form elements
const lineOrderForm = document.getElementById('lineOrderForm');
const deliveryType = document.getElementById('deliveryType');
const addressGroup = document.getElementById('addressGroup');
const orderAddress = document.getElementById('orderAddress');
const paymentMethod = document.getElementById('paymentMethod');
const bankInstructions = document.getElementById('bankInstructions');
const linePayInstructions = document.getElementById('linePayInstructions');

// Summary elements
const summarySubtotal = document.getElementById('summarySubtotal');
const summaryShipping = document.getElementById('summaryShipping');
const summaryTotal = document.getElementById('summaryTotal');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  loadMenu();
  setupEventListeners();
  loadCartFromSession();
}

// --- Event Listeners ---
function setupEventListeners() {
  // Sticky Navbar on scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Mobile Menu Toggle
  menuToggleBtn.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    const icon = menuToggleBtn.querySelector('i');
    if (navLinks.classList.contains('open')) {
      icon.className = 'fa-solid fa-xmark';
    } else {
      icon.className = 'fa-solid fa-bars';
    }
  });

  // Close mobile menu when link is clicked
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuToggleBtn.querySelector('i').className = 'fa-solid fa-bars';
    });
  });

  // Cart Drawer open/close
  cartToggleBtn.addEventListener('click', openCart);
  closeDrawerBtn.addEventListener('click', closeCart);
  drawerOverlay.addEventListener('click', closeCart);

  // Category Filtering
  filterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      renderMenu(filter);
    });
  });

  // FAQ Accordion
  document.querySelectorAll('.faq-header').forEach(faqHeader => {
    faqHeader.addEventListener('click', () => {
      const item = faqHeader.parentElement;
      const content = item.querySelector('.faq-content');
      
      // Close all other FAQs
      document.querySelectorAll('.faq-item').forEach(otherItem => {
        if (otherItem !== item && otherItem.classList.contains('active')) {
          otherItem.classList.remove('active');
          otherItem.querySelector('.faq-content').style.maxHeight = null;
        }
      });

      // Toggle current FAQ
      item.classList.toggle('active');
      if (item.classList.contains('active')) {
        content.style.maxHeight = content.scrollHeight + 'px';
      } else {
        content.style.maxHeight = null;
      }
    });
  });

  // Form conditional fields
  deliveryType.addEventListener('change', () => {
    const val = deliveryType.value;
    if (val === 'pickup') {
      addressGroup.style.display = 'none';
      orderAddress.removeAttribute('required');
    } else {
      addressGroup.style.display = 'block';
      orderAddress.setAttribute('required', 'required');
    }
    updateCartSummary();
  });

  paymentMethod.addEventListener('change', () => {
    const val = paymentMethod.value;
    if (val === 'bank_transfer') {
      bankInstructions.style.display = 'block';
      linePayInstructions.style.display = 'none';
    } else {
      bankInstructions.style.display = 'none';
      linePayInstructions.style.display = 'block';
    }
  });

  // Submit Order Form (LINE redirection)
  lineOrderForm.addEventListener('submit', handleOrderSubmit);
}

// --- Menu loading & rendering ---
async function loadMenu() {
  try {
    // 1. Try to load from Supabase if credentials are saved in localStorage
    const savedUrl = localStorage.getItem('supabase_url');
    const savedKey = localStorage.getItem('supabase_anon_key');
    
    if (savedUrl && savedKey) {
      const response = await fetch(`${savedUrl}/rest/v1/menu_items?select=*`, {
        headers: {
          'apikey': savedKey,
          'Authorization': `Bearer ${savedKey}`
        }
      });
      if (response.ok) {
        menuItems = await response.json();
        console.log('Successfully fetched menu from Supabase.');
        renderMenu('all');
        return;
      }
    }
  } catch (err) {
    console.warn('Supabase fetch failed, falling back to local files...', err);
  }

  // 2. Fallback to local menu.json
  try {
    const response = await fetch('menu.json');
    if (response.ok) {
      menuItems = await response.json();
      console.log('Successfully fetched menu from local menu.json.');
      renderMenu('all');
      return;
    }
  } catch (err) {
    console.error('Local menu.json fetch failed.', err);
  }

  // 3. Fallback to hardcoded array if all else fails
  menuItems = [
    {
      "id": "1",
      "name_zh": "招牌手工泡菜 배추김치",
      "name_ko": "招牌 배추김치 (포기김치)",
      "category": "kimchi",
      "price": 250,
      "unit": "500g",
      "description_zh": "正宗韓式手工製作，使用韓國進口辣椒粉，口感爽脆，酸甜適中，越放越香濃。",
      "description_ko": "한국산 고춧가루와 신선한 배추로 직접 담근 정통 수제 김치. 아삭하고 시원한 맛.",
      "spicy": 2,
      "image_url": "assets/cabbage_kimchi.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "2",
      "name_zh": "爽脆醃蘿蔔塊 깍두기",
      "name_ko": "아삭 깍두기",
      "category": "kimchi",
      "price": 180,
      "unit": "500g",
      "description_zh": "嚴選甜美白蘿蔔切塊，口感極致爽脆，是搭配湯飯、拉麵的完美良伴。",
      "description_ko": "신선한 무를 썰어 버무린 깍두기. 씹을 때마다 퍼지는 시원함 and 아삭함이 일품.",
      "spicy": 2,
      "image_url": "assets/kkakdugi.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "3",
      "name_zh": "香濃醬醃小蔥泡菜 파김치",
      "name_ko": "알싸한 파김치",
      "category": "kimchi",
      "price": 280,
      "unit": "300g",
      "description_zh": "濃郁的蔥香與特製韓式魚露完美融合，微辣帶甜，韓國烤肉與泡麵的黃金搭檔。",
      "description_ko": "알싸한 쪽파의 향과 감칠맛 나는 양념이 어우러져 짜파게티나 삼겹살에 곁들이면 최고인 파김치.",
      "spicy": 3,
      "image_url": "assets/green_onion_kimchi.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "4",
      "name_zh": "鮮美韭菜泡菜 부추김치",
      "name_ko": "향긋한 부추김치",
      "category": "kimchi",
      "price": 220,
      "unit": "300g",
      "description_zh": "獨特韭菜香氣，口感鮮嫩多汁，富含營養，適合拌飯或作為燒烤配菜。",
      "description_ko": "향긋한 부추와 매콤한 고춧가루 양념으로 버무려 신선하고 활력 가득한 부추김치.",
      "spicy": 2,
      "image_url": "assets/chive_kimchi.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "5",
      "name_zh": "韓式經典辣炒豬肉餐盒 (附飯)",
      "name_ko": "제육볶음 도시락 (밀프랩)",
      "category": "mealprep",
      "price": 185,
      "unit": "1人份 (450g)",
      "description_zh": "微辣開胃的炒豬五花肉，配上精選韓式配菜與香Q米飯。微波或電鍋加熱即食！",
      "description_ko": "매콤달콤하게 볶아낸 제육볶음과 밥, 반찬이 포함된 든든한 한 끼 밀프랩.",
      "spicy": 2,
      "image_url": "assets/jeyuk_mealprep.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "6",
      "name_zh": "秘製醬牛肉家常伴菜 장조림",
      "name_ko": "소고기 메추리알 장조림",
      "category": "banchan",
      "price": 260,
      "unit": "200g",
      "description_zh": "慢火精燉牛腱肉至軟嫩入味，配上香滑鵪鶉蛋，鹹甜醬香，是最受小朋友歡迎的飯小菜。",
      "description_ko": "소고기와 메추리알을 짭조름한 간장 양념에 조려낸 대표 밥도둑 반찬.",
      "spicy": 0,
      "image_url": "assets/jangjorim.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "7",
      "name_zh": "經典手工拌雜菜 잡채",
      "name_ko": "궁중 버섯 잡채",
      "category": "banchan",
      "price": 160,
      "unit": "250g",
      "description_zh": "Q彈韓國QQ冬粉，拌入香菇、菠菜、紅蘿蔔、洋蔥，淋上特製芝麻香油，香氣撲鼻。",
      "description_ko": "쫄깃한 당면과 다양한 채소, 버섯을 고소한 참기름에 버무려 낸 정통 잡채.",
      "spicy": 0,
      "image_url": "assets/japchae.png",
      "shopee_url": "https://shopee.tw"
    },
    {
      "id": "8",
      "name_zh": "大醬豆腐燉湯餐盒 (附飯)",
      "name_ko": "차돌 된장찌개 도시락 (밀프랩)",
      "category": "mealprep",
      "price": 195,
      "unit": "1人份 (500g)",
      "description_zh": "以韓國牛骨湯與黃豆醬熬製的濃郁湯頭，加入牛五花與嫩豆腐。熱氣騰騰的家鄉味。",
      "description_ko": "차돌박이와 구수한 된장, 부드러운 두부를 넣고 끓여낸 찌개와 밥 세트.",
      "spicy": 1,
      "image_url": "assets/denjang_mealprep.png",
      "shopee_url": "https://shopee.tw"
    }
  ];
  renderMenu('all');
}

function renderMenu(filter) {
  menuGrid.innerHTML = '';
  
  const filtered = filter === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.category === filter);

  if (filtered.length === 0) {
    menuGrid.innerHTML = `
      <div class="text-center" style="grid-column: 1/-1; padding: 60px; color: var(--text-muted);">
        <i class="fa-solid fa-box-open" style="font-size: 3rem; margin-bottom: 16px; opacity: 0.5;"></i>
        <p>目前該分類下沒有商品，敬請期待！</p>
      </div>
    `;
    return;
  }

  filtered.forEach(item => {
    const spicyIndicators = Array(Number(item.spicy || 0)).fill('<i class="fa-solid fa-pepper-hot" style="color: var(--primary);"></i>').join('');
    const spicyBadge = item.spicy > 0 
      ? `<span class="badge badge-spicy"><i class="fa-solid fa-pepper-hot"></i> 辣度 ${item.spicy}</span>` 
      : '<span class="badge" style="background-color: rgba(62, 107, 72, 0.1); color: var(--secondary); border: 1px solid rgba(62,107,72,0.2);">不辣</span>';

    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <div class="product-img-wrapper">
        <img src="${item.image_url || 'https://images.unsplash.com/photo-1583064313642-a4c149486411?auto=format&fit=crop&w=400&q=80'}" alt="${item.name_zh}">
        <div class="product-tag-overlay">
          <span class="product-badge">${getCategoryName(item.category)}</span>
        </div>
      </div>
      <div class="product-info">
        <div class="product-header">
          <h3 class="product-title-zh">${item.name_zh}</h3>
          <div class="product-price">NT$ ${item.price}<span>/${item.unit || '份'}</span></div>
        </div>
        <div class="product-title-ko">${item.name_ko || ''}</div>
        <p class="product-desc">${item.description_zh || ''}</p>
        <div style="margin-bottom: 16px; display:flex; align-items:center; gap:8px;">
          ${spicyBadge}
        </div>
        <div class="product-actions">
          <button class="btn btn-primary btn-add-order" onclick="addToCart('${item.id}')">
            <i class="fa-solid fa-plus"></i> 加入訂購單
          </button>
          ${item.shopee_url ? `
            <a href="${item.shopee_url}" target="_blank" class="btn-shopee-link" title="前往蝦皮購買">
              <i class="fa-solid fa-bag-shopping"></i>
            </a>
          ` : ''}
        </div>
      </div>
    `;
    menuGrid.appendChild(card);
  });
}

function getCategoryName(cat) {
  switch (cat) {
    case 'kimchi': return '泡菜系列';
    case 'banchan': return '家常小菜';
    case 'mealprep': return '即食餐盒';
    default: return '其他';
  }
}

// --- Cart Operations ---
function openCart() {
  orderDrawer.classList.add('open');
  drawerOverlay.classList.add('active');
  updateCartUI();
}

function closeCart() {
  orderDrawer.classList.remove('open');
  drawerOverlay.classList.remove('active');
}

window.addToCart = function(id) {
  const product = menuItems.find(item => item.id.toString() === id.toString());
  if (!product) return;

  const existing = cart.find(item => item.id.toString() === id.toString());
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name_zh: product.name_zh,
      price: product.price,
      unit: product.unit,
      quantity: 1,
      image_url: product.image_url
    });
  }

  saveCartToSession();
  updateCartCount();
  
  // Show visual feedback - pulse cart count
  cartToggleBtn.classList.add('pulse');
  setTimeout(() => cartToggleBtn.classList.remove('pulse'), 500);

  // Auto open cart
  openCart();
};

window.updateQty = function(id, delta) {
  const item = cart.find(item => item.id.toString() === id.toString());
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(item => item.id.toString() !== id.toString());
  }

  saveCartToSession();
  updateCartUI();
  updateCartCount();
};

window.removeFromCart = function(id) {
  cart = cart.filter(item => item.id.toString() !== id.toString());
  saveCartToSession();
  updateCartUI();
  updateCartCount();
};

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = count;
}

function updateCartUI() {
  if (cart.length === 0) {
    cartItemsList.innerHTML = `
      <div class="cart-empty-state">
        <div class="cart-empty-icon"><i class="fa-solid fa-basket-shopping"></i></div>
        <p>您的訂購單是空的</p>
        <p style="font-size: 0.8rem; margin-top: 8px;">快去挑選好吃的泡菜與伴菜吧！</p>
      </div>
    `;
    updateCartSummary();
    return;
  }

  cartItemsList.innerHTML = '';
  cart.forEach(item => {
    const itemEl = document.createElement('div');
    itemEl.className = 'cart-item';
    itemEl.innerHTML = `
      <img src="${item.image_url || 'https://images.unsplash.com/photo-1583064313642-a4c149486411?auto=format&fit=crop&w=80&q=80'}" alt="${item.name_zh}" class="cart-item-img">
      <div class="cart-item-details">
        <div class="cart-item-title">${item.name_zh}</div>
        <div class="cart-item-price">NT$ ${item.price} <span style="font-size: 0.8rem; font-weight:normal; color:var(--text-muted)">/${item.unit || '份'}</span></div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="updateQty('${item.id}', -1)"><i class="fa-solid fa-minus"></i></button>
          <span class="qty-val">${item.quantity}</span>
          <button class="qty-btn" onclick="updateQty('${item.id}', 1)"><i class="fa-solid fa-plus"></i></button>
          
          <button class="remove-cart-item" onclick="removeFromCart('${item.id}')">刪除</button>
        </div>
      </div>
    `;
    cartItemsList.appendChild(itemEl);
  });

  updateCartSummary();
}

function updateCartSummary() {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const deliveryVal = deliveryType.value;
  const rule = SHIPPING_RULES[deliveryVal] || { fee: 0, freeThreshold: Infinity };
  
  let shipping = rule.fee;
  if (subtotal >= rule.freeThreshold) {
    shipping = 0;
  }

  const total = subtotal + shipping;

  summarySubtotal.textContent = `NT$ ${subtotal.toLocaleString()}`;
  summaryShipping.textContent = shipping === 0 
    ? (subtotal >= rule.freeThreshold ? '免運費' : 'NT$ 0') 
    : `NT$ ${shipping}`;
  summaryTotal.textContent = `NT$ ${total.toLocaleString()}`;
}

// --- Order Submission ---
function handleOrderSubmit(e) {
  e.preventDefault();
  
  if (cart.length === 0) {
    alert('您的訂購單是空的，無法送出訂單。');
    return;
  }

  const name = document.getElementById('orderName').value.trim();
  const phone = document.getElementById('orderPhone').value.trim();
  const delType = deliveryType.value;
  const address = orderAddress.value.trim();
  const payment = paymentMethod.value;
  const note = document.getElementById('orderNote').value.trim();

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const rule = SHIPPING_RULES[delType];
  const shipping = subtotal >= rule.freeThreshold ? 0 : rule.fee;
  const total = subtotal + shipping;

  // Format Order Message Text
  let message = `【 飯饌 오늘반찬 - LINE 訂購單 】\n`;
  message += `━━━━━━━━━━━━━━━━━━━\n`;
  message += `👤 訂購人姓名：${name}\n`;
  message += `📞 聯絡電話　：${phone}\n`;
  message += `🚚 配送方式　：${rule.name}\n`;
  if (delType !== 'pickup') {
    message += `📍 配送地址　：${address}\n`;
  }
  message += `💳 付款方式　：${payment === 'line_pay' ? 'LINE Pay' : '銀行匯款/轉帳'}\n`;
  if (note) {
    message += `📝 備註需求　：${note}\n`;
  }
  message += `━━━━━━━━━━━━━━━━━━━\n`;
  message += `🛒 訂購明細：\n`;
  
  cart.forEach((item, index) => {
    message += `${index + 1}. ${item.name_zh} (${item.unit}) x ${item.quantity} = NT$ ${item.price * item.quantity}\n`;
  });
  
  message += `━━━━━━━━━━━━━━━━━━━\n`;
  message += `💰 小計金額　：NT$ ${subtotal}\n`;
  message += `📦 配送運費　：NT$ ${shipping === 0 ? '0 (已免運)' : shipping}\n`;
  message += `💎 應付總額　：NT$ ${total}\n`;
  message += `━━━━━━━━━━━━━━━━━━━\n`;
  message += `* 系統已為您複製此訂購單。傳送此訊息後，店家將為您確認訂單並引導後續付款，感謝您的訂購！`;

  // Copy to clipboard
  copyToClipboard(message)
    .then(() => {
      // Toast / Alert feedback
      alert('🎉 訂單已自動複製！即將為您打開 LINE。請在對話框中貼上訊息傳送給我們。');
      
      // Open LINE link
      // Deep link to LINE app chat with prefilled text (if supported) or just open chat.
      // We will link to their Line official account URL or open line with text.
      // Typical LINE official account URL format: https://line.me/R/ti/p/@your_line_id
      // Direct text sharing URL: https://line.me/R/share?text= (Universal share link)
      const lineLink = `https://line.me/R/share?text=${encodeURIComponent(message)}`;
      window.open(lineLink, '_blank');
    })
    .catch(err => {
      console.error('Failed to copy text: ', err);
      // Fallback
      alert('複製失敗，請手動複製以下訂單內容並發送到 LINE：\n\n' + message);
    });
}

async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  } else {
    // Fallback for non-HTTPS or unsupported browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed'; // Avoid scrolling to bottom
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return Promise.resolve();
    } catch (err) {
      document.body.removeChild(textArea);
      return Promise.reject(err);
    }
  }
}

// --- Session Storage Backup ---
function saveCartToSession() {
  sessionStorage.setItem('banchan_cart', JSON.stringify(cart));
}

function loadCartFromSession() {
  const saved = sessionStorage.getItem('banchan_cart');
  if (saved) {
    try {
      cart = JSON.parse(saved);
      updateCartUI();
      updateCartCount();
    } catch (e) {
      cart = [];
    }
  }
}
