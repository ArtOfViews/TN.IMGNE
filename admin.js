
const C = window.TN_CONFIG;
const client = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);

let session = null;
let products = [];
let orders = [];

const $ = id => document.getElementById(id);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function notify(message) {
  const toast = $("adminToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}

function getProductImages(product) {
  const images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (!images.length && product.image_url) {
    images.push(product.image_url);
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

  const form = Object.fromEntries(new FormData(event.target));

  const result = await client.auth.signInWithPassword({
    email: form.email,
    password: form.password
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
  await Promise.all([
    loadProducts(),
    loadOrders()
  ]);
}

async function loadProducts() {
  const result = await client
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) {
    notify(result.error.message);
    return;
  }

  products = result.data || [];

  $("statProducts").textContent = products.length;
  $("statLow").textContent = products.filter(p => Number(p.stock) <= 5).length;

  renderProducts();
}

function renderProducts() {
  $("productTable").innerHTML = `
    <table>
      <thead>
        <tr>
          <th>IMAGE</th>
          <th>PRODUCT</th>
          <th>CATEGORY</th>
          <th>PRICE</th>
          <th>STOCK</th>
          <th>STATUS</th>
          <th>ACTIONS</th>
        </tr>
      </thead>
      <tbody>
        ${products.map(product => {
          const images = getProductImages(product);
          const cover = images[0];

          return `
            <tr>
              <td>
                ${cover
                  ? `<img src="${esc(cover)}" alt="${esc(product.name)}">`
                  : "—"
                }
                ${images.length > 1
                  ? `<small>+${images.length - 1} photos</small>`
                  : ""
                }
              </td>
              <td>${esc(product.name)}</td>
              <td>${esc(product.category)}</td>
              <td>${Number(product.price).toLocaleString("id-ID")}</td>
              <td>${Number(product.stock)}</td>
              <td>${product.is_active ? "VISIBLE" : "HIDDEN"}</td>
              <td>
                <div class="table-actions">
                  <button onclick="editProduct('${esc(product.id)}')">EDIT</button>
                  <button class="danger" onclick="deleteProduct('${esc(product.id)}')">DELETE</button>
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
  $("productForm").hidden = true;
  $("productForm").reset();
  $("imagePreview").innerHTML = "";
};

function renderImagePreview(urls = []) {
  const preview = $("imagePreview");

  preview.innerHTML = urls.map((url, index) => `
    <div class="image-preview-item">
      <img src="${esc(url)}" alt="Product image ${index + 1}">
      <small>${index === 0 ? "COVER IMAGE" : `PHOTO ${index + 1}`}</small>
    </div>
  `).join("");
}

function openForm(product = null) {
  const form = $("productForm");

  form.hidden = false;
  form.reset();

  $("imagePreview").innerHTML = "";
  $("formTitle").textContent = product ? "EDIT PRODUCT" : "ADD PRODUCT";

  if (product) {
    for (const [key, value] of Object.entries(product)) {
      const element = form.elements[key];

      if (!element) continue;

      if (key === "sizes" || key === "colors") {
        element.value = (value || []).join(", ");
      } else if (key === "is_active") {
        element.checked = Boolean(value);
      } else if (key !== "image_url" && key !== "images") {
        element.value = value ?? "";
      }
    }

    const oldImages = getProductImages(product);

    form.dataset.oldImages = JSON.stringify(oldImages);
    form.dataset.editingId = product.id;

    renderImagePreview(oldImages);
  } else {
    form.elements.is_active.checked = true;
    form.dataset.oldImages = "[]";
    form.dataset.editingId = "";
  }

  form.scrollIntoView({ behavior: "smooth" });
}

window.editProduct = id => {
  const product = products.find(p => String(p.id) === String(id));

  if (product) openForm(product);
};

window.deleteProduct = async id => {
  if (!confirm("Delete this product?")) return;

  const result = await client
    .from("products")
    .delete()
    .eq("id", id);

  if (result.error) {
    notify(result.error.message);
  } else {
    notify("Product deleted");
    loadProducts();
  }
};

// Preview foto yang baru dipilih
$("imageFiles").onchange = event => {
  const form = $("productForm");

  let oldImages = [];

  try {
    oldImages = JSON.parse(form.dataset.oldImages || "[]");
  } catch {
    oldImages = [];
  }

  const newFiles = [...event.target.files];

  const newPreviews = newFiles.map(file => URL.createObjectURL(file));

  renderImagePreview([
    ...oldImages,
    ...newPreviews
  ]);
};

// Upload banyak foto ke Supabase Storage
async function uploadProductImages(files) {
  const uploadedUrls = [];

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      throw new Error(`${file.name} is not an image`);
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error(`${file.name} exceeds the 5 MB limit`);
    }

    const extension = file.name.split(".").pop().replace(/[^a-zA-Z0-9]/g, "");
    const path = `${crypto.randomUUID()}.${extension || "jpg"}`;

    const upload = await client.storage
      .from("product-images")
      .upload(path, file, {
        upsert: false,
        contentType: file.type
      });

    if (upload.error) {
      throw upload.error;
    }

    const publicResult = client.storage
      .from("product-images")
      .getPublicUrl(path);

    uploadedUrls.push(publicResult.data.publicUrl);
  }

  return uploadedUrls;
}

// Simpan produk baru atau perubahan produk
$("productForm").onsubmit = async event => {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);

  const id = data.get("id") || form.dataset.editingId || null;

  let oldImages = [];

  try {
    oldImages = JSON.parse(form.dataset.oldImages || "[]");
  } catch {
    oldImages = [];
  }

  const files = [...$("imageFiles").files];
  const submitButton = form.querySelector('[type="submit"]');

  const originalButtonText = submitButton?.textContent;

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "SAVING...";
  }

  try {
    let newImages = [];

    if (files.length) {
      notify("Uploading product photos...");
      newImages = await uploadProductImages(files);
    }

    const allImages = [
      ...oldImages,
      ...newImages
    ];

    const record = {
      name: data.get("name"),
      category: data.get("category"),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),
      sizes: (data.get("sizes") || "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean),
      colors: (data.get("colors") || "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean),
      tag: data.get("tag"),
      code: data.get("code"),
      description: data.get("description"),
      is_active: form.elements.is_active.checked,

      // Foto pertama menjadi foto sampul
      image_url: allImages[0] || null,

      // Semua foto produk disimpan di kolom JSONB
      images: allImages
    };

    let result;

    if (id) {
      result = await client
        .from("products")
        .update(record)
        .eq("id", id);
    } else {
      result = await client
        .from("products")
        .insert(record);
    }

    if (result.error) {
      throw result.error;
    }

    notify("Product saved successfully");

    form.hidden = true;
    form.reset();

    $("imagePreview").innerHTML = "";

    await loadProducts();
  } catch (error) {
    console.error("Product save error:", error);
    notify(error.message || "Unable to save product");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText || "SAVE PRODUCT";
    }
  }
};

// ORDERS
async function loadOrders() {
  const result = await client
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) {
    notify(result.error.message);
    return;
  }

  orders = result.data || [];

  $("statOrders").textContent = orders.length;

  $("statPaid").textContent = orders.filter(order =>
    order.payment_status === "settlement" ||
    order.payment_status === "capture"
  ).length;

  renderOrders();
}

function renderOrders() {
  $("ordersTable").innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ORDER</th>
          <th>CUSTOMER / DELIVERY</th>
          <th>TOTAL</th>
          <th>PAYMENT</th>
          <th>FULFILLMENT</th>
          <th>TRACKING NUMBER</th>
          <th>DATE</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map(order => `
          <tr>
            <td>
              <b>${esc(order.order_code)}</b><br>
              <small>
                ${esc((order.items || []).map(item =>
                  `${item.name} ×${item.quantity}`
                ).join(", "))}
              </small>
            </td>

            <td>
              ${esc(order.customer_name)}<br>
              ${esc(order.email)}<br>
              <small>
                ${esc(order.phone)} · ${esc(order.city || "")}
              </small>
            </td>

            <td>Rp${Number(order.total).toLocaleString("id-ID")}</td>

            <td>
              ${esc(order.payment_status || "pending")}<br>
              <small>${esc(order.payment_type || "")}</small>
            </td>

            <td>
              <select onchange="updateFulfillment('${esc(order.id)}',this.value)">
                <option value="new" ${order.fulfillment_status === "new" ? "selected" : ""}>new</option>
                <option value="processing" ${order.fulfillment_status === "processing" ? "selected" : ""}>processing</option>
                <option value="shipped" ${order.fulfillment_status === "shipped" ? "selected" : ""}>shipped</option>
                <option value="completed" ${order.fulfillment_status === "completed" ? "selected" : ""}>completed</option>
                <option value="cancelled" ${order.fulfillment_status === "cancelled" ? "selected" : ""}>cancelled</option>
              </select>
            </td>

            <td>
              <input
                id="track-${esc(order.id)}"
                value="${esc(order.tracking_number || "")}"
                placeholder="Resi / tracking"
                style="min-width:135px"
              >
              <button onclick="saveTracking('${esc(order.id)}')">SAVE</button>
            </td>

            <td>${new Date(order.created_at).toLocaleDateString("id-ID")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

window.updateFulfillment = async (id, value) => {
  const result = await client
    .from("orders")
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

  const update = {
    tracking_number: value
  };

  if (value) {
    update.fulfillment_status = "shipped";
  }

  const result = await client
    .from("orders")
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

// TAB DASHBOARD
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
