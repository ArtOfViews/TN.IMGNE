
const C = window.TN_CONFIG;
const client = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);

let session = null;
let products = [];
let orders = [];
let selectedImages = [];

const $ = id => document.getElementById(id);

const notify = message => {
  const toast = $("adminToast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
};

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function productImages(product) {
  let images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (!images.length && product.image_url) {
    images = [product.image_url];
  }

  return [...new Set(images)];
}

async function init() {
  const result = await client.auth.getSession();
  session = result.data.session;
  if (session) showDashboard();
}

function showDashboard() {
  $("loginPanel").hidden = true;
  $("dashboard").hidden = false;
  loadAll();
}

$("loginForm").onsubmit = async event => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(event.target));

  const result = await client.auth.signInWithPassword({
    email: data.email,
    password: data.password
  });

  if (result.error) {
    $("loginMessage").textContent = result.error.message;
  } else {
    session = result.data.session;
    showDashboard();
  }
};

$("logout").onclick = async () => {
  await client.auth.signOut();
  location.reload();
};

async function loadAll() {
  await Promise.all([loadProducts(), loadOrders()]);
}

async function loadProducts() {
  const result = await client.from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) return notify(result.error.message);

  products = result.data || [];

  $("statProducts").textContent = products.length;
  $("statLow").textContent = products.filter(p => p.stock <= 5).length;

  renderProducts();
}

function renderProducts() {
  $("productTable").innerHTML = `
    <table>
      <thead>
        <tr>
          <th>IMAGE</th><th>PRODUCT</th><th>CATEGORY</th>
          <th>PRICE</th><th>STOCK</th><th>STATUS</th><th>ACTIONS</th>
        </tr>
      </thead>
      <tbody>
        ${products.map(p => {
          const images = productImages(p);

          return `
            <tr>
              <td>
                ${images[0] ? `<img src="${esc(images[0])}" alt="">` : "—"}
                ${images.length > 1 ? `<small> +${images.length - 1} photos</small>` : ""}
              </td>
              <td>${esc(p.name)}</td>
              <td>${esc(p.category)}</td>
              <td>${Number(p.price).toLocaleString("id-ID")}</td>
              <td>${p.stock}</td>
              <td>${p.is_active ? "VISIBLE" : "HIDDEN"}</td>
              <td>
                <div class="table-actions">
                  <button type="button" onclick="editProduct('${esc(p.id)}')">EDIT</button>
                  <button type="button" class="danger" onclick="deleteProduct('${esc(p.id)}')">DELETE</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

$("newProduct").onclick = () => openForm();

$("cancelProduct").onclick = () => {
  const form = $("productForm");
  form.hidden = true;
  form.reset();
  clearSelectedImages();
};

function clearSelectedImages() {
  selectedImages.forEach(item => {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  });

  selectedImages = [];
  renderImagePreview();
}

function openForm(product) {
  const form = $("productForm");

  form.hidden = false;
  form.reset();

  $("formTitle").textContent = product ? "EDIT PRODUCT" : "ADD PRODUCT";

  clearSelectedImages();

  if (product) {
    selectedImages = productImages(product).map(url => ({
      url,
      existing: true
    }));

    for (const [key, value] of Object.entries(product)) {
      const element = form.elements[key];

      if (!element) continue;

      if (key === "sizes" || key === "colors") {
        element.value = (value || []).join(", ");
      } else if (key === "is_active") {
        element.checked = !!value;
      } else if (key !== "image_url" && key !== "images") {
        element.value = value ?? "";
      }
    }
  } else {
    form.elements.is_active.checked = true;
  }

  renderImagePreview();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

window.editProduct = id => {
  openForm(products.find(p => String(p.id) === String(id)));
};

window.deleteProduct = async id => {
  if (!confirm("Delete this product?")) return;

  const result = await client.from("products").delete().eq("id", id);

  if (result.error) {
    notify(result.error.message);
  } else {
    notify("Product deleted");
    loadProducts();
  }
};

/* MULTIPLE IMAGE PREVIEW */

function renderImagePreview() {
  const wrap = $("imagePreview");

  wrap.innerHTML = selectedImages.map((item, index) => `
    <div class="image-preview-item">
      <img src="${esc(item.url)}" alt="Product photo ${index + 1}">
      <button
        type="button"
        aria-label="Remove photo"
        onclick="removeProductImage(${index})"
      >×</button>
      <small>
        ${index === 0 ? "COVER" : "PHOTO " + (index + 1)}
        ${item.existing ? " · SAVED" : " · NEW"}
      </small>
    </div>
  `).join("") || "<small>No photos selected yet.</small>";
}

window.removeProductImage = index => {
  const item = selectedImages[index];

  if (item?.previewUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }

  selectedImages.splice(index, 1);
  renderImagePreview();
};

/*
  Tambahkan foto tanpa menghapus foto yang sebelumnya dipilih.
  Input dikosongkan setelah setiap pemilihan agar file yang sama
  bisa dipilih kembali jika diperlukan.
*/

$("imageFiles").addEventListener("change", event => {
  const files = Array.from(event.target.files);

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      notify("Please select image files only");
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify(file.name + ": maximum 5 MB per image");
      continue;
    }

    const previewUrl = URL.createObjectURL(file);

    selectedImages.push({
      file,
      url: previewUrl,
      previewUrl,
      existing: false
    });
  }

  event.target.value = "";
  renderImagePreview();
});

/* UPLOAD TO SUPABASE */

async function uploadImage(file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `products/${crypto.randomUUID()}-${safeName}`;

  const result = await client.storage
    .from("product-images")
    .upload(path, file, {
      upsert: false,
      cacheControl: "31536000"
    });

  if (result.error) throw result.error;

  const publicResult = client.storage
    .from("product-images")
    .getPublicUrl(path);

  return publicResult.data.publicUrl;
}

/* SAVE PRODUCT */

$("productForm").onsubmit = async event => {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);
  const id = data.get("id");

  const button = form.querySelector(".acid-btn");
  const oldText = button.textContent;

  button.disabled = true;
  button.textContent = "SAVING...";

  try {
    const urls = [];

    for (const item of selectedImages) {
      if (item.existing) {
        urls.push(item.url);
      } else if (item.file) {
        const uploadedUrl = await uploadImage(item.file);
        urls.push(uploadedUrl);
      }
    }

    const record = {
      name: data.get("name").trim(),
      category: data.get("category"),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),
      sizes: data.get("sizes").split(",").map(x => x.trim()).filter(Boolean),
      colors: data.get("colors").split(",").map(x => x.trim()).filter(Boolean),
      tag: data.get("tag"),
      code: data.get("code"),
      description: data.get("description"),
      is_active: form.elements.is_active.checked,
      images: urls,
      image_url: urls[0] || null
    };

    const result = id
      ? await client.from("products").update(record).eq("id", id)
      : await client.from("products").insert(record);

    if (result.error) throw result.error;

    notify("Product saved successfully");

    form.hidden = true;
    form.reset();
    clearSelectedImages();

    await loadProducts();

  } catch (error) {
    notify(error.message || "Could not save product");
  } finally {
    button.disabled = false;
    button.textContent = oldText;
  }
};

/* ORDERS */

async function loadOrders() {
  const result = await client.from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) return notify(result.error.message);

  orders = result.data || [];

  $("statOrders").textContent = orders.length;
  $("statPaid").textContent = orders.filter(o =>
    o.payment_status === "settlement" ||
    o.payment_status === "capture"
  ).length;

  renderOrders();
}

function renderOrders() {
  $("ordersTable").innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ORDER</th><th>CUSTOMER / DELIVERY</th><th>TOTAL</th>
          <th>PAYMENT</th><th>FULFILLMENT</th><th>TRACKING NUMBER</th><th>DATE</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map(o => `
          <tr>
            <td>
              <b>${esc(o.order_code)}</b><br>
              <small>${esc((o.items || []).map(x => `${x.name} ×${x.quantity}`).join(", "))}</small>
            </td>
            <td>
              ${esc(o.customer_name)}<br>
              ${esc(o.email)}<br>
              <small>${esc(o.phone)} · ${esc(o.city || "")}</small>
            </td>
            <td>Rp${Number(o.total).toLocaleString("id-ID")}</td>
            <td>
              ${esc(o.payment_status || "pending")}<br>
              <small>${esc(o.payment_type || "")}</small>
            </td>
            <td>
              <select onchange="updateFulfillment('${esc(o.id)}',this.value)">
                <option value="new" ${o.fulfillment_status === "new" ? "selected" : ""}>new</option>
                <option value="processing" ${o.fulfillment_status === "processing" ? "selected" : ""}>processing</option>
                <option value="shipped" ${o.fulfillment_status === "shipped" ? "selected" : ""}>shipped</option>
                <option value="completed" ${o.fulfillment_status === "completed" ? "selected" : ""}>completed</option>
                <option value="cancelled" ${o.fulfillment_status === "cancelled" ? "selected" : ""}>cancelled</option>
              </select>
            </td>
            <td>
              <input id="track-${esc(o.id)}" value="${esc(o.tracking_number || "")}" placeholder="Resi / tracking" style="min-width:135px">
              <button type="button" onclick="saveTracking('${esc(o.id)}')">SAVE</button>
            </td>
            <td>${new Date(o.created_at).toLocaleDateString("id-ID")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

window.updateFulfillment = async (id, value) => {
  const result = await client.from("orders")
    .update({ fulfillment_status: value })
    .eq("id", id);

  if (result.error) {
    notify(result.error.message);
  } else {
    notify("Order status updated");
    loadOrders();
  }
};

window.saveTracking = async id => {
  const value = $("track-" + id).value.trim();

  const update = { tracking_number: value };
  if (value) update.fulfillment_status = "shipped";

  const result = await client.from("orders")
    .update(update)
    .eq("id", id);

  if (result.error) {
    notify(result.error.message);
  } else {
    notify("Tracking number saved");
    loadOrders();
  }
};

$("refreshOrders").onclick = loadOrders;

document.querySelectorAll(".tab").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    $("productsTab").hidden = button.dataset.tab !== "productsTab";
    $("ordersTab").hidden = button.dataset.tab !== "ordersTab";
  };
});

init();
