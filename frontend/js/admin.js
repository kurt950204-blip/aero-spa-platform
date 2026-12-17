async function loadAdminProducts() {
  const tbody = document.getElementById("admin-products-tbody");
  const res = await fetch(`${API_BASE}/api/products`);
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
          <input type="number" id="price-${p.id}" value="${p.price}" min="0" style="width:100px;" />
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
    alert(`已更新 ${productId} 定價為 NT$ ${price}`);
    loadAdminProducts();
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
    loadAdminProducts();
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
        <td>${r.product_name}<br />數量：${r.quantity}</td>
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
    loadAdminInquiries();
  } else {
    alert("更新詢價單失敗");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadAdminProducts();
  loadAdminInquiries();
});
