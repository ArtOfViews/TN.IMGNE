
const C = window.TN_CONFIG;
const client = window.supabase.createClient(
  C.SUPABASE_URL,
  C.SUPABASE_ANON_KEY
);

let session = null;
let products = [];
let orders = [];
let selectedImages = [];

const $ = id => document.getElementById(id);

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

function notify(message) {
  const toast = $("adminToast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3500);
}

function productImages(product) {
  let images = [];

  if (Array.isArray(product.images)) {
    images = product.images.filter(Boolean);
  }

  if (!images.length && product.image_url) {
    images = [product.image_url];
  }

  return [...new Set(images)];
}

function cleanupPreviews() {
  selectedImages.forEach(item => {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  });
}

async function init() {
  const result = await client.auth.getSession();

  if (result.error) {
    $("loginMessage").textContent = result.error.message;
    return;
  }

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
    return;
  }

  session = result.data.session;
  showDashboard();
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
  $("statLow").textContent =
    products.filter(product => product.stock <= 5).length;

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
          const images = productImages(product);

          return `
            <tr>
              <td>
                ${images[0]
                  ? `<img src="${esc(images[0])}" alt="">`
                  : "—"
                }
                ${images.length > 1
                  ? `<small> +${images.length - 1} photos</small>`
                  : ""
                }
              </td>
              <td>${esc(product.name)}</td>
              <td>${esc(product.category)}</td>
              <td>${Number(product.price).toLocaleString("id-ID")}</td>
              <td>${product.stock}</td>
              <td>${product.is_active ? "VISIBLE" : "HIDDEN"}</td>
              <td>
                <div class="table-actions">
                  <button type="button"
                    onclick="editProduct('${esc(product.id)}')">
                    EDIT
                  </button>
                  <button type="button" class="danger"
                    onclick="deleteProduct('${esc(product.id)}')">
                    DELETE
                  </button>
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

  cleanupPreviews();
  selectedImages = [];

  form.hidden = true;
  form.reset();

  renderImagePreview();
};

function openForm(product = null) {
  const form = $("productForm");

  cleanupPreviews();
  selectedImages = [];

  form.reset();
  form.hidden = false;

  $("formTitle").textContent = product
    ? "EDIT PRODUCT"
    : "ADD PRODUCT";

  if (product) {
    for (const [key, value] of Object.entries(product)) {
      const element = form.elements[key];

      if (!element) continue;

      if (key === "sizes" || key === "colors") {
        element.value = (value || []).join(", ");
      } else if (key === "is_active") {
        element.checked = !!value;
      } else if (key !== "images" && key !== "image_url") {
        element.value = value ?? "";
      }
    }

    selectedImages = productImages(product).map(url => ({
      url,
      existing: true
    }));

  } else {
    form.elements.is_active.checked = true;
  }

  renderImagePreview();

  form.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

window.editProduct = id => {
  const product = products.find(
    item => String(item.id) === String(id)
  );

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
    return;
  }

  notify("Product deleted");
  loadProducts();
};

/* MULTIPLE IMAGE PREVIEW */

function renderImagePreview() {
  const wrap = $("imagePreview");

  wrap.innerHTML = selectedImages.map((item, index) => `
    <div class="image-preview-item">
      <img
        src="${esc(item.url)}"
        alt="Product photo ${index + 1}"
      >

      <button
        type="button"
        class="remove-image"
        onclick="removeProductImage(${index})"
        aria-label="Remove photo"
      >×</button>

      <small>
        ${index === 0 ? "COVER" : "PHOTO " + (index + 1)}
        ${item.existing ? " · SAVED" : " · NEW"}
      </small>
    </div>
  `).join("");

  if (!selectedImages.length) {
    wrap.innerHTML = "<small>No photos selected yet.</small>";
  }
}

window.removeProductImage = index => {
  const item = selectedImages[index];

  if (item?.previewUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }

  selectedImages.splice(index, 1);
  renderImagePreview();
};

/* SELECT MULTIPLE FILES */

$("imageFiles").addEventListener("change", event => {
  const files = Array.from(event.target.files || []);

  if (!files.length) return;

  let added = 0;

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      notify(`${file.name}: file bukan gambar`);
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify(`${file.name}: ukuran maksimal 5 MB`);
      continue;
    }

    const previewUrl = URL.createObjectURL(file);

    selectedImages.push({
      file,
      url: previewUrl,
      previewUrl,
      existing: false
    });

    added++;
  }

  event.target.value = "";
  renderImagePreview();

  if (added > 0) {
    notify(`${added} foto berhasil ditambahkan ke daftar`);
  }
});

/* UPLOAD IMAGE TO SUPABASE */

async function uploadImage(file) {
  const safeName = file.name.replace(
    /[^a-zA-Z0-9._-]/g,
    "-"
  );

  const path =
    `products/${crypto.randomUUID()}-${safeName}`;

  const result = await client.storage
    .from("product-images")
    .upload(path, file, {
      upsert: false,
      cacheControl: "31536000"
    });

  if (result.error) {
    throw result.error;
  }

  const publicResult = client.storage
    .from("product-images")
    .getPublicUrl(path);

  const url = publicResult.data?.publicUrl;

  if (!url) {
    throw new Error("Could not generate public image URL");
  }

  return url;
}

/* SAVE PRODUCT AND ALL IMAGES */

$("productForm").onsubmit = async event => {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);
  const id = data.get("id");

  const button = form.querySelector(
    'button[type="submit"]'
  );

  const originalText = button.textContent;

  button.disabled = true;

  try {
    const urls = [];

    for (let index = 0; index < selectedImages.length; index++) {
      const item = selectedImages[index];

      if (item.existing) {
        urls.push(item.url);
      } else if (item.file) {
        button.textContent =
          `UPLOADING ${index + 1}/${selectedImages.length}...`;

        const uploadedUrl = await uploadImage(item.file);
        urls.push(uploadedUrl);
      }
    }

    button.textContent = "SAVING PRODUCT...";

    const record = {
      name: String(data.get("name") || "").trim(),
      category: data.get("category"),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),

      sizes: String(data.get("sizes") || "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean),

      colors: String(data.get("colors") || "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean),

      tag: data.get("tag"),
      code: data.get("code"),
      description: data.get("description"),

      is_active: form.elements.is_active.checked,

      images: urls,
      image_url: urls[0] || null
    };

    const result = id
      ? await client
          .from("products")
          .update(record)
          .eq("id", id)
      : await client
          .from("products")
          .insert(record);

    if (result.error) {
      throw result.error;
    }

    notify(
      `Product saved successfully · ${urls.length} photo(s)`
    );

    cleanupPreviews();
    selectedImages = [];

    form.hidden = true;
    form.reset();

    await loadProducts();

  } catch (error) {
    console.error("Product save error:", error);
    notify(error.message || "Could not save product");

  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
};

/* ORDERS */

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
              <button type="button" onclick="saveTracking('${esc(order.id)}')">
                SAVE
              </button>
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
    return;
  }

  notify("Order status updated");
  loadOrders();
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
    return;
  }

  notify("Tracking number saved");
  loadOrders();
};

$("refreshOrders").onclick = loadOrders;

/* DASHBOARD TABS */

document.querySelectorAll(".tab").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    $("productsTab").hidden =
      button.dataset.tab !== "productsTab";

    $("ordersTab").hidden =
      button.dataset.tab !== "ordersTab";
  };
});

init();
