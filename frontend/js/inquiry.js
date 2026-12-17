let productList = [];

async function loadProductOptions() {
  const select = document.getElementById("product-select");
  const res = await fetch(`${API_BASE}/api/products?active_only=true`);
  productList = await res.json();

  select.innerHTML = productList
    .map((p) => `<option value="${p.id}">${p.id} - ${p.name} (NT$ ${p.price.toLocaleString()})</option>`)
    .join("");

  const params = new URLSearchParams(window.location.search);
  const preselected = params.get("product");
  if (preselected && productList.some((p) => p.id === preselected)) {
    select.value = preselected;
  }

  updateEstimate();
}

function updateEstimate() {
  const select = document.getElementById("product-select");
  const qtyInput = document.getElementById("quantity");
  const selected = productList.find((p) => p.id === select.value);
  if (!selected) return;

  const unitPrice = selected.price;
  const qty = Number(qtyInput.value || 1);
  const subtotal = unitPrice * qty;

  const shippingFee = 150;
  const total = subtotal + shippingFee;

  document.getElementById("unit-price").textContent = `NT$ ${unitPrice.toLocaleString()}`;
  document.getElementById("estimated-total").textContent = `NT$ ${total.toLocaleString()}`;
  document.getElementById("estimated-total").dataset.rawTotal = total;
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
        <td>${r.quantity}</td>
        <td>NT$ ${Number(r.estimated_total).toLocaleString()}</td>
        <td><strong>${r.status}</strong></td>
        <td>${r.admin_reply || '<span class="muted">尚未回覆</span>'}</td>
        <td>${r.created_at}</td>
      </tr>
    `
    )
    .join("");
}

async function handleSubmit(event) {
  event.preventDefault();
  const msg = document.getElementById("form-message");
  msg.textContent = "送出中...";

  const rawTotal = document.getElementById("estimated-total").dataset.rawTotal || "0";

  const payload = {
    customer_name: document.getElementById("customer-name").value.trim(),
    company: document.getElementById("company").value.trim(),
    email: document.getElementById("email").value.trim(),
    product_id: document.getElementById("product-select").value,
    quantity: Number(document.getElementById("quantity").value),
    estimated_total: Number(rawTotal),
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

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProductOptions();
  loadInquiries();

  document.getElementById("product-select").addEventListener("change", updateEstimate);
  document.getElementById("quantity").addEventListener("input", updateEstimate);
  document.getElementById("inquiry-form").addEventListener("submit", handleSubmit);
});
