let draftItems = [];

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

    if (!products.length) {
      grid.innerHTML = "<p>找不到符合條件的產品。</p>";
      return;
    }

    grid.innerHTML = products
      .map(
        (p) => `
        <div class="product-card">
          <img src="${p.image_url}" alt="${p.name}" />
          <h3>${p.name}</h3>
          <div class="muted">編號：${p.id} ｜ 分類：${p.category}</div>
          <p>${p.specs}</p>
          <div class="price-text">NT$ ${p.price.toLocaleString()}</div>
          <div style="margin-top:8px; display:flex; gap:6px;">
            <button type="button" onclick="addToDraft('${p.id}', '${p.name}', ${p.price})">加入暫存清單</button>
            <a href="/inquiry.html?product=${encodeURIComponent(p.id)}">
              <button type="button">立即詢價</button>
            </a>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    grid.innerHTML = `<p style="color:red;">載入產品失敗：${err.message}</p>`;
  }
}

function addToDraft(id, name, price) {
  draftItems.push({ id, name, price });
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    return;
  }
  ul.innerHTML = draftItems
    .map((item, idx) => `<li>#${idx + 1} [${item.id}] ${item.name} - NT$ ${item.price.toLocaleString()}</li>`)
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProducts();

  document.getElementById("btn-search").addEventListener("click", loadProducts);
  document.getElementById("category-select").addEventListener("change", loadProducts);
});
