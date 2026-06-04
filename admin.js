/**
 * 飯饌 오늘반찬 (Banchan O-neul Banchan)
 * Admin Dashboard JS - Handles CRUD, LocalStorage fallback, JSON export, and Supabase integration
 */

// --- Constants & Hashed Password ---
// Default admin password is 'banchantoday'
const ADMIN_PASSWORD_PIN = "banchantoday";

// --- Global State ---
let menuItems = [];
let dbConnected = false;

// --- DOM Elements ---
const authPanel = document.getElementById('authPanel');
const authForm = document.getElementById('authForm');
const adminPasswordInput = document.getElementById('adminPassword');
const authStatusMsg = document.getElementById('authStatusMsg');
const adminWrapper = document.getElementById('adminWrapper');
const btnLogout = document.getElementById('btnLogout');

// Stats Elements
const statTotalItems = document.getElementById('statTotalItems');
const statKimchi = document.getElementById('statKimchi');
const statBanchan = document.getElementById('statBanchan');
const statMealprep = document.getElementById('statMealprep');

// Workspace Elements
const itemsTableBody = document.getElementById('itemsTableBody');
const btnAddItem = document.getElementById('btnAddItem');
const btnExportJson = document.getElementById('btnExportJson');

// Database Settings Form
const dbConfigForm = document.getElementById('dbConfigForm');
const supabaseUrlInput = document.getElementById('supabaseUrl');
const supabaseKeyInput = document.getElementById('supabaseKey');
const btnSyncToSupabase = document.getElementById('btnSyncToSupabase');
const btnClearConfig = document.getElementById('btnClearConfig');

// Modal Elements
const itemModalOverlay = document.getElementById('itemModalOverlay');
const modalTitle = document.getElementById('modalTitle');
const itemForm = document.getElementById('itemForm');
const itemIdInput = document.getElementById('itemId');
const itemNameZhInput = document.getElementById('itemNameZh');
const itemNameKoInput = document.getElementById('itemNameKo');
const itemCategorySelect = document.getElementById('itemCategory');
const itemSpicySelect = document.getElementById('itemSpicy');
const itemPriceInput = document.getElementById('itemPrice');
const itemUnitInput = document.getElementById('itemUnit');
const itemImageUrlInput = document.getElementById('itemImageUrl');
const itemShopeeUrlInput = document.getElementById('itemShopeeUrl');
const itemDescZhInput = document.getElementById('itemDescZh');
const itemDescKoInput = document.getElementById('itemDescKo');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const imagePreview = document.getElementById('imagePreview');
const btnCloseModal = document.getElementById('btnCloseModal');
const btnCancelModal = document.getElementById('btnCancelModal');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  setupEventListeners();
});

// --- Authentication Functions ---
function checkAuth() {
  const isAuth = sessionStorage.getItem('banchan_admin_auth');
  if (isAuth === 'true') {
    showDashboard();
  } else {
    showAuthPanel();
  }
}

function showAuthPanel() {
  authPanel.style.display = 'block';
  adminWrapper.style.display = 'none';
}

function showDashboard() {
  authPanel.style.display = 'none';
  adminWrapper.style.display = 'block';
  
  // Initialize Database Settings Input fields from LocalStorage
  const savedUrl = localStorage.getItem('supabase_url');
  const savedKey = localStorage.getItem('supabase_anon_key');
  if (savedUrl) supabaseUrlInput.value = savedUrl;
  if (savedKey) supabaseKeyInput.value = savedKey;

  loadMenuData();
}

function handleLogin(e) {
  e.preventDefault();
  const val = adminPasswordInput.value.trim();
  
  if (val === ADMIN_PASSWORD_PIN) {
    sessionStorage.setItem('banchan_admin_auth', 'true');
    authStatusMsg.style.color = '#3E6B48';
    authStatusMsg.textContent = '驗證成功！正在登入...';
    setTimeout(() => {
      adminPasswordInput.value = '';
      authStatusMsg.textContent = '';
      showDashboard();
    }, 800);
  } else {
    authStatusMsg.style.color = '#9E1C1C';
    authStatusMsg.textContent = '密碼錯誤，請重新輸入！';
    adminPasswordInput.value = '';
    adminPasswordInput.focus();
  }
}

function handleLogout() {
  if (confirm('確定要登出管理後台嗎？')) {
    sessionStorage.removeItem('banchan_admin_auth');
    showAuthPanel();
  }
}

// --- Menu Data Operations ---
async function loadMenuData() {
  // Reset
  menuItems = [];
  
  // 1. Try to load from LocalStorage modifications first
  const localData = localStorage.getItem('banchan_menu_local');
  if (localData) {
    try {
      menuItems = JSON.parse(localData);
      console.log('Loaded menu from local modifications cache.');
    } catch (e) {
      menuItems = [];
    }
  }

  const savedUrl = localStorage.getItem('supabase_url');
  const savedKey = localStorage.getItem('supabase_anon_key');
  
  if (savedUrl && savedKey) {
    // Try to connect to Supabase
    try {
      const response = await fetch(`${savedUrl}/rest/v1/menu_items?select=*`, {
        headers: {
          'apikey': savedKey,
          'Authorization': `Bearer ${savedKey}`
        }
      });
      if (response.ok) {
        const cloudData = await response.json();
        dbConnected = true;
        // Merge cloud data to local if local is empty
        if (menuItems.length === 0) {
          menuItems = cloudData;
          localStorage.setItem('banchan_menu_local', JSON.stringify(menuItems));
        }
        btnSyncToSupabase.disabled = false;
        console.log('Connected to Supabase and fetched items.');
      } else {
        console.warn('Failed to load menu from Supabase. Falling back to local data.');
      }
    } catch (err) {
      console.error('Supabase connection error:', err);
    }
  }

  // 2. If no data, load from static menu.json
  if (menuItems.length === 0) {
    try {
      const response = await fetch('menu.json');
      if (response.ok) {
        menuItems = await response.json();
        localStorage.setItem('banchan_menu_local', JSON.stringify(menuItems));
        console.log('Loaded menu from default menu.json.');
      }
    } catch (err) {
      console.error('Failed to load menu.json fallback.', err);
    }
  }

  renderItemsTable();
  updateStats();
}

function renderItemsTable() {
  itemsTableBody.innerHTML = '';
  
  if (menuItems.length === 0) {
    itemsTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center" style="padding: 48px; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 2.5rem; margin-bottom: 12px; opacity: 0.5;"></i>
          <p>目前沒有菜單品項，請點擊右上方新增！</p>
        </td>
      </tr>
    `;
    return;
  }

  menuItems.forEach(item => {
    const spicyText = Array(Number(item.spicy || 0)).fill('🌶').join('');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <img src="${item.image_url || 'https://images.unsplash.com/photo-1583064313642-a4c149486411?auto=format&fit=crop&w=80&q=80'}" alt="${item.name_zh}" class="table-img">
      </td>
      <td>
        <div class="table-item-name">${item.name_zh}</div>
        <div class="table-item-subname">${item.name_ko || ''}</div>
      </td>
      <td>
        <span class="badge" style="background-color: var(--bg-secondary); color: var(--text-dark)">${getCategoryLabel(item.category)}</span>
      </td>
      <td>
        <strong>NT$ ${item.price}</strong> / ${item.unit || '份'}
      </td>
      <td>
        <span style="color: var(--primary); font-weight:bold;">${spicyText || '不辣'}</span>
      </td>
      <td>
        ${item.shopee_url ? `<a href="${item.shopee_url}" target="_blank" style="color: #FE5722; font-size: 1.1rem;" title="查看蝦皮商品"><i class="fa-solid fa-bag-shopping"></i></a>` : '<span style="color:var(--text-muted)">-</span>'}
      </td>
      <td>
        <div class="action-buttons">
          <button class="btn-action btn-edit" onclick="openEditModal('${item.id}')" title="編輯品項"><i class="fa-solid fa-pen-to-square"></i></button>
          <button class="btn-action btn-delete" onclick="handleDeleteItem('${item.id}')" title="刪除品項"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    `;
    itemsTableBody.appendChild(tr);
  });
}

function updateStats() {
  statTotalItems.textContent = menuItems.length;
  statKimchi.textContent = menuItems.filter(item => item.category === 'kimchi').length;
  statBanchan.textContent = menuItems.filter(item => item.category === 'banchan').length;
  statMealprep.textContent = menuItems.filter(item => item.category === 'mealprep').length;
}

function getCategoryLabel(cat) {
  switch (cat) {
    case 'kimchi': return '泡菜系列';
    case 'banchan': return '家常伴菜';
    case 'mealprep': return '即食餐盒';
    default: return '其他';
  }
}

// --- DB Config Operations ---
async function handleSaveDbSettings(e) {
  e.preventDefault();
  const url = supabaseUrlInput.value.trim();
  const key = supabaseKeyInput.value.trim();

  if (!url || !key) {
    alert('請填寫完整的 Supabase URL 與 Anon Key！');
    return;
  }

  // Test Connection
  try {
    const response = await fetch(`${url}/rest/v1/menu_items?select=id&limit=1`, {
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`
      }
    });

    if (response.ok) {
      localStorage.setItem('supabase_url', url);
      localStorage.setItem('supabase_anon_key', key);
      dbConnected = true;
      btnSyncToSupabase.disabled = false;
      alert('🟢 資料庫連接測試成功！設定已儲存。');
      loadMenuData();
    } else {
      throw new Error(`HTTP Error Status: ${response.status}`);
    }
  } catch (err) {
    alert('🔴 資料庫連接失敗，請確認 URL 與 Anon Key 是否正確。\n\n詳細錯誤: ' + err.message);
  }
}

function handleClearDbSettings() {
  if (confirm('確定要清除雲端資料庫的設定嗎？系統將切換回本地快取運作。')) {
    localStorage.removeItem('supabase_url');
    localStorage.removeItem('supabase_anon_key');
    supabaseUrlInput.value = '';
    supabaseKeyInput.value = '';
    dbConnected = false;
    btnSyncToSupabase.disabled = true;
    alert('已清除雲端設定，目前使用本地暫存。');
    loadMenuData();
  }
}

// Mass uploads local items cache to Supabase
async function handleSyncToSupabase() {
  const url = localStorage.getItem('supabase_url');
  const key = localStorage.getItem('supabase_anon_key');
  if (!url || !key) return;

  if (!confirm(`確定要將目前的 ${menuItems.length} 項本地菜單資料同步上傳到 Supabase 雲端資料庫嗎？（這將覆蓋或新增對應品項）`)) {
    return;
  }

  btnSyncToSupabase.disabled = true;
  btnSyncToSupabase.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 同步中...';

  try {
    let successCount = 0;
    // Loop and upload
    for (const item of menuItems) {
      const payload = { ...item };
      // Ensure ID is treated properly (in Supabase it can be integer/text)
      
      const res = await fetch(`${url}/rest/v1/menu_items`, {
        method: 'POST',
        headers: {
          'apikey': key,
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates' // Upsert header in Supabase postgrest
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        successCount++;
      } else {
        const errMsg = await res.text();
        console.error(`Sync failed for item ${item.name_zh}:`, errMsg);
      }
    }
    alert(`🎉 菜單同步完成！成功上傳/更新 ${successCount} 項產品。`);
  } catch (err) {
    alert('同步失敗：' + err.message);
  } finally {
    btnSyncToSupabase.disabled = false;
    btnSyncToSupabase.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> 同步本地菜單至雲端';
    loadMenuData();
  }
}

// --- Item Modal & Form Operations ---
function openAddModal() {
  modalTitle.textContent = '新增菜單品項';
  itemIdInput.value = '';
  itemForm.reset();
  imagePreviewContainer.style.display = 'none';
  imagePreview.src = '';
  
  itemModalOverlay.classList.add('active');
}

window.openEditModal = function(id) {
  const item = menuItems.find(i => i.id.toString() === id.toString());
  if (!item) return;

  modalTitle.textContent = '編輯菜單品項';
  itemIdInput.value = item.id;
  itemNameZhInput.value = item.name_zh;
  itemNameKoInput.value = item.name_ko || '';
  itemCategorySelect.value = item.category;
  itemSpicySelect.value = item.spicy || 0;
  itemPriceInput.value = item.price;
  itemUnitInput.value = item.unit || '';
  itemImageUrlInput.value = item.image_url || '';
  itemShopeeUrlInput.value = item.shopee_url || '';
  itemDescZhInput.value = item.description_zh || '';
  itemDescKoInput.value = item.description_ko || '';

  // Trigger image preview
  if (item.image_url) {
    imagePreview.src = item.image_url;
    imagePreviewContainer.style.display = 'block';
  } else {
    imagePreviewContainer.style.display = 'none';
  }

  itemModalOverlay.classList.add('active');
};

function closeModal() {
  itemModalOverlay.classList.remove('active');
}

async function handleSaveItem(e) {
  e.preventDefault();
  
  const id = itemIdInput.value;
  const nameZh = itemNameZhInput.value.trim();
  const nameKo = itemNameKoInput.value.trim();
  const category = itemCategorySelect.value;
  const spicy = parseInt(itemSpicySelect.value);
  const price = parseInt(itemPriceInput.value);
  const unit = itemUnitInput.value.trim();
  const imageUrl = itemImageUrlInput.value.trim();
  const shopeeUrl = itemShopeeUrlInput.value.trim();
  const descZh = itemDescZhInput.value.trim();
  const descKo = itemDescKoInput.value.trim();

  const savedUrl = localStorage.getItem('supabase_url');
  const savedKey = localStorage.getItem('supabase_anon_key');

  const itemPayload = {
    id: id || Date.now().toString(), // Generate numeric string ID if empty
    name_zh: nameZh,
    name_ko: nameKo,
    category: category,
    spicy: spicy,
    price: price,
    unit: unit,
    image_url: imageUrl,
    shopee_url: shopeeUrl || null,
    description_zh: descZh,
    description_ko: descKo
  };

  // Sync to database if connected
  if (dbConnected && savedUrl && savedKey) {
    try {
      let response;
      if (id) {
        // Edit Mode: update on Supabase
        response = await fetch(`${savedUrl}/rest/v1/menu_items?id=eq.${id}`, {
          method: 'PATCH',
          headers: {
            'apikey': savedKey,
            'Authorization': `Bearer ${savedKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(itemPayload)
        });
      } else {
        // Add Mode: insert to Supabase
        response = await fetch(`${savedUrl}/rest/v1/menu_items`, {
          method: 'POST',
          headers: {
            'apikey': savedKey,
            'Authorization': `Bearer ${savedKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify(itemPayload)
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Supabase API write failed.');
      }
    } catch (err) {
      alert('🔴 雲端資料庫儲存失敗，但已儲存至您本機暫存中。\n詳細錯誤: ' + err.message);
    }
  }

  // Update local cache
  if (id) {
    // Edit item
    const idx = menuItems.findIndex(i => i.id.toString() === id.toString());
    if (idx !== -1) menuItems[idx] = itemPayload;
  } else {
    // Add item
    menuItems.push(itemPayload);
  }

  // Save local Modifications
  localStorage.setItem('banchan_menu_local', JSON.stringify(menuItems));
  
  closeModal();
  renderItemsTable();
  updateStats();
  alert('✨ 品項儲存成功！');
}

window.handleDeleteItem = async function(id) {
  const item = menuItems.find(i => i.id.toString() === id.toString());
  if (!item) return;

  if (!confirm(`確定要刪除「${item.name_zh}」這個菜單品項嗎？此動作無法復原！`)) {
    return;
  }

  const savedUrl = localStorage.getItem('supabase_url');
  const savedKey = localStorage.getItem('supabase_anon_key');

  if (dbConnected && savedUrl && savedKey) {
    try {
      const response = await fetch(`${savedUrl}/rest/v1/menu_items?id=eq.${id}`, {
        method: 'DELETE',
        headers: {
          'apikey': savedKey,
          'Authorization': `Bearer ${savedKey}`
        }
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Supabase DELETE request failed.');
      }
    } catch (err) {
      alert('🔴 雲端資料庫刪除失敗，但已在您的本機暫存中移除。\n詳細錯誤: ' + err.message);
    }
  }

  // Update local list
  menuItems = menuItems.filter(i => i.id.toString() !== id.toString());
  localStorage.setItem('banchan_menu_local', JSON.stringify(menuItems));
  
  renderItemsTable();
  updateStats();
  alert('🗑 品項已刪除！');
};

// --- JSON Config Export ---
function handleExportJson() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(menuItems, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", "menu.json");
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  alert('📁 `menu.json` 檔案下載成功！您只需將此檔案上傳覆蓋網頁目錄中的 `menu.json`，即可在不安裝資料庫的情況下完成網站菜單更新。');
}

// --- Event Listeners Bindings ---
function setupEventListeners() {
  // Auth Form Submit
  authForm.addEventListener('submit', handleLogin);
  
  // Logout Trigger
  btnLogout.addEventListener('click', handleLogout);

  // DB Config Form
  dbConfigForm.addEventListener('submit', handleSaveDbSettings);
  btnClearConfig.addEventListener('click', handleClearDbSettings);
  btnSyncToSupabase.addEventListener('click', handleSyncToSupabase);

  // Modal open/close buttons
  btnAddItem.addEventListener('click', openAddModal);
  btnCloseModal.addEventListener('click', closeModal);
  btnCancelModal.addEventListener('click', closeModal);
  itemModalOverlay.addEventListener('click', (e) => {
    if (e.target === itemModalOverlay) closeModal();
  });

  // Modal Save submit
  itemForm.addEventListener('submit', handleSaveItem);

  // JSON Export button
  btnExportJson.addEventListener('click', handleExportJson);

  // Dynamic Image preview binding
  itemImageUrlInput.addEventListener('input', () => {
    const url = itemImageUrlInput.value.trim();
    if (url) {
      imagePreview.src = url;
      imagePreviewContainer.style.display = 'block';
    } else {
      imagePreviewContainer.style.display = 'none';
    }
  });

  // Handle image loading error gracefully in preview
  imagePreview.addEventListener('error', () => {
    imagePreview.src = 'https://images.unsplash.com/photo-1583064313642-a4c149486411?auto=format&fit=crop&w=80&q=80';
  });
}
