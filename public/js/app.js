const API_BASE = "";
let draftItems = [];
let activeProductList = [];

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("aero_user") || "null");
  } catch {
    return null;
  }
}

function renderUserPanel() {
  const container = document.getElementById("user-panel");
  if (!container) return;

  const user = getCurrentUser();
  const adminNotice = document.getElementById("admin-auth-notice");

  if (user) {
    container.innerHTML = `
      <span>登入中：<strong>${user.display_name}</strong> (${user.role})</span>
      <button type="button" id="btn-logout">登出</button>
    `;
    if (adminNotice) adminNotice.style.display = "none";
    document.getElementById("btn-logout").addEventListener("click", () => {
      localStorage.removeItem("aero_user");
      renderUserPanel();
    });
  } else {
    container.innerHTML = `
      <input type="text" id="login-user" placeholder="帳號" value="jack" />
      <input type="password" id="login-pass" placeholder="密碼" value="aero123" />
      <button type="button" id="btn-login">登入</button>
    `;
    if (adminNotice) adminNotice.style.display = "block";
    document.getElementById("btn-login").addEventListener("click", async () => {
      const username = document.getElementById("login-user").value.trim();
      const password = document.getElementById("login-pass").value;
      try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        if (!res.ok) {
          const errData = await res.json();
          alert(`登入失敗：${errData.detail || res.status}`);
          return;
        }
        const userData = await res.json();
        localStorage.setItem("aero_user", JSON.stringify(userData));
        renderUserPanel();
      } catch (err) {
        alert(`登入發生錯誤：${err.message}`);
      }
    });
  }
}

async function checkHealth() {
  const badge = document.getElementById("db-mode-badge");
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    const data = await res.json();
    badge.textContent = `資料庫連線模式：${data.database_mode}`;
  } catch {
    badge.textContent = "資料庫狀態：無法連線";
  }
}

function switchView(viewName, preselectedProductId = null) {
  const validViews = ["products", "inquiry", "admin"];
  const target = validViews.includes(viewName) ? viewName : "products";

  document.querySelectorAll(".spa-view").forEach((el) => {
    el.style.display = el.id === `view-${target}` ? "block" : "none";
  });

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.view === target);
  });

  if (window.location.hash !== `#${target}`) {
    history.replaceState(null, "", `#${target}`);
  }

  if (target === "products") {
    loadProducts();
  } else if (target === "inquiry") {
    loadProductOptions(preselectedProductId);
    loadInquiries();
  } else if (target === "admin") {
    loadAdminProducts();
    loadAdminInquiries();
  }
}

async function loadProducts() {
  const category = document.getElementById("category-select").value;
  const keyword = document.getElementById("keyword-input").value.trim();

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (category && category !== "全部") {
    params.set("category", category);
  }
  if (keyword) {
    params.set("keyword", keyword);
  }

  const grid = document.getElementById("product-grid");
  grid.textContent = "載入中...";

  try {
    const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
    const products = await res.json();
    const visibleProducts = products.filter((p) => p.is_active === true);

    if (!visibleProducts.length) {
      grid.innerHTML = "<p>找不到符合條件的上架產品。</p>";
      return;
    }

    grid.innerHTML = visibleProducts
      .map(
        (p) => `
        <div class="product-card">
          <img src="${p.image_url}" alt="${p.name}" />
          <h3>${p.name}</h3>
          <div class="muted">編號：${p.id} ｜ 分類：${p.category}</div>
          <p>${p.specs}</p>
          <div class="price-text">NT$ ${Number(p.price).toLocaleString()}</div>
          <div style="margin-top:8px; display:flex; gap:6px;">
            <button type="button" onclick="addToDraft('${p.id}', '${p.name}', ${Number(p.price)})">加入暫存清單</button>
            <button type="button" onclick="goToInquiry('${p.id}')">立即詢價</button>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<p style="color:red;">載入產品失敗：${err.message}</p>`;
  }
}

function goToInquiry(productId) {
  switchView("inquiry", productId);
}

function addToDraft(id, name, price) {
  draftItems.push({ id, name, price: Number(price) });
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    return;
  }
  ul.innerHTML = draftItems
    .map((item, idx) => `<li>#${idx + 1} [${item.id}] ${item.name} - NT$ ${Number(item.price).toLocaleString()}</li>`)
    .join("");
}
async function loadProductOptions(preselectedId = null) {
  const select = document.getElementById("product-select");
  const res = await fetch(`${API_BASE}/api/products?active_only=true`);
  const products = await res.json();
  activeProductList = products.filter((p) => p.is_active === true);

  if (!activeProductList.length) {
    select.innerHTML = '<option value="">目前無上架商品</option>';
    updateEstimate();
    return;
  }

  select.innerHTML = activeProductList
    .map((p) => `<option value="${p.id}">${p.id} - ${p.name} (NT$ ${Number(p.price).toLocaleString()})</option>`)
    .join("");

  if (preselectedId && activeProductList.some((p) => p.id === preselectedId)) {
    select.value = preselectedId;
  }

  updateEstimate();
}

function updateEstimate() {
  const select = document.getElementById("product-select");
  const qtyInput = document.getElementById("quantity");
  const selected = activeProductList.find((p) => p.id === select.value);

  if (!selected) {
    document.getElementById("unit-price").textContent = "NT$ 0";
    document.getElementById("estimated-total").textContent = "NT$ 0";
    document.getElementById("estimated-total").dataset.rawTotal = "0";
    return;
  }

  const unitPrice = Number(selected.price);
  const qty = Math.max(1, Number(qtyInput.value) || 1);
  const subtotal = unitPrice * qty;
  const shippingFee = 150;
  const total = subtotal + shippingFee;

  document.getElementById("unit-price").textContent = `NT$ ${unitPrice.toLocaleString()}`;
  document.getElementById("estimated-total").textContent = `NT$ ${total.toLocaleString()}`;
  document.getElementById("estimated-total").dataset.rawTotal = String(total);
}

async function loadInquiries() {
  const tbody = document.getElementById("inquiry-tbody");
  const res = await fetch(`${API_BASE}/api/inquiries`);
  const rows = await res.json();

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="8">目前沒有詢價紀錄。</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>#${r.id}</td>
        <td>${r.customer_name}<br /><span class="muted">${r.company}</span></td>
        <td>${r.product_name} (${r.product_id})</td>
        <td>${Number(r.quantity)}</td>
        <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
        <td><strong>${r.status}</strong></td>
        <td>${r.admin_reply || '<span class="muted">尚未回覆</span>'}</td>
        <td>${r.created_at}</td>
      </tr>
    `
    )
    .join("");
}

async function handleInquirySubmit(event) {
  event.preventDefault();
  const msg = document.getElementById("form-message");
  msg.textContent = "送出中...";

  const rawTotal = Number(document.getElementById("estimated-total").dataset.rawTotal || 0);
  const payload = {
    customer_name: document.getElementById("customer-name").value.trim(),
    company: document.getElementById("company").value.trim(),
    email: document.getElementById("email").value.trim(),
    product_id: document.getElementById("product-select").value,
    quantity: Number(document.getElementById("quantity").value),
    estimated_total: rawTotal,
    notes: document.getElementById("notes").value.trim(),
  };

  try {
    const res = await fetch(`${API_BASE}/api/inquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      msg.style.color = "red";
      msg.textContent = `送出失敗：${err.detail || res.status}`;
      return;
    }
    msg.style.color = "green";
    msg.textContent = "詢價單已成功送出，我們將盡快與您聯繫！";
    document.getElementById("inquiry-form").reset();
    document.getElementById("quantity").value = "2";
    updateEstimate();
    loadInquiries();
  } catch (err) {
    msg.style.color = "red";
    msg.textContent = `送出失敗：${err.message}`;
  }
}

async function loadAdminProducts() {
  const tbody = document.getElementById("admin-products-tbody");
  const res = await fetch(`${API_BASE}/api/products?active_only=false`);
  const products = await res.json();

  tbody.innerHTML = products
    .map(
      (p) => `
      <tr>
        <td>${p.id}</td>
        <td>${p.name}</td>
        <td>${p.category}</td>
        <td>${p.is_active ? '<span class="badge-on">上架中</span>' : '<span class="badge-off">已下架</span>'}</td>
        <td>
          <input type="number" id="price-${p.id}" value="${Number(p.price)}" min="0" style="width:100px;" />
        </td>
        <td>
          <button type="button" onclick="savePrice('${p.id}')">更新定價</button>
          <button type="button" onclick="toggleActive('${p.id}', ${!p.is_active})">
            ${p.is_active ? "設為下架" : "重新上架"}
          </button>
        </td>
      </tr>
    `
    )
    .join("");
}

async function savePrice(productId) {
  const price = Number(document.getElementById(`price-${productId}`).value);
  const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ price }),
  });
  if (res.ok) {
    alert(`已更新 ${productId} 定價為 NT$ ${price.toLocaleString()}`);
    await loadAdminProducts();
    await loadProducts();
    await loadProductOptions();
  } else {
    alert("更新定價失敗");
  }
}

async function toggleActive(productId, nextActive) {
  const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ is_active: nextActive }),
  });
  if (res.ok) {
    alert(`已將 ${productId} 狀態改為：${nextActive ? "上架中" : "已下架"}`);
    await loadAdminProducts();
    await loadProducts();
    await loadProductOptions();
  } else {
    alert("切換上下架失敗");
  }
}

async function loadAdminInquiries() {
  const tbody = document.getElementById("admin-inquiries-tbody");
  const res = await fetch(`${API_BASE}/api/inquiries`);
  const rows = await res.json();

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7">目前沒有詢價單。</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>#${r.id}</td>
        <td>${r.customer_name}<br /><span class="muted">${r.company}</span><br /><span class="muted">${r.email}</span></td>
        <td>${r.product_name}<br />數量：${Number(r.quantity)}</td>
        <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
        <td>
          <select id="status-${r.id}">
            <option value="待處理" ${r.status === "待處理" ? "selected" : ""}>待處理</option>
            <option value="報價中" ${r.status === "報價中" ? "selected" : ""}>報價中</option>
            <option value="已回覆" ${r.status === "已回覆" ? "selected" : ""}>已回覆</option>
            <option value="已結案" ${r.status === "已結案" ? "selected" : ""}>已結案</option>
          </select>
        </td>
        <td>
          <textarea id="reply-${r.id}" rows="2" style="width:220px;">${r.admin_reply || ""}</textarea>
        </td>
        <td>
          <button type="button" onclick="saveInquiryReply(${r.id})">儲存回覆</button>
        </td>
      </tr>
    `
    )
    .join("");
}

async function saveInquiryReply(inquiryId) {
  const status = document.getElementById(`status-${inquiryId}`).value;
  const admin_reply = document.getElementById(`reply-${inquiryId}`).value.trim();

  const res = await fetch(`${API_BASE}/api/inquiries/${inquiryId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, admin_reply }),
  });
  if (res.ok) {
    alert(`已更新詢價單 #${inquiryId}`);
    await loadAdminInquiries();
    await loadInquiries();
  } else {
    alert("更新詢價單失敗");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  checkHealth();

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      switchView(link.dataset.view);
    });
  });

  document.getElementById("btn-search").addEventListener("click", loadProducts);
  document.getElementById("category-select").addEventListener("change", loadProducts);
  document.getElementById("product-select").addEventListener("change", updateEstimate);
  document.getElementById("quantity").addEventListener("input", updateEstimate);
  document.getElementById("inquiry-form").addEventListener("submit", handleInquirySubmit);

  const initialHash = window.location.hash.replace("#", "") || "products";
  switchView(initialHash);
});
