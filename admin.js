
const C = window.TN_CONFIG;

if (!C || !window.supabase) {
  alert("Supabase configuration is missing. Check config.js.");
  throw new Error("Supabase configuration missing");
}

const client = window.supabase.createClient(
  C.SUPABASE_URL,
  C.SUPABASE_ANON_KEY
);

let session = null;
let products = [];
let orders = [];
let selectedImages = [];
let lightboxIndex = 0;
let editingProductId = null;

const $ = id => document.getElementById(id);

const notify = message => {
  const toast = $("adminToast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.adminToastTimer);
  window.adminToastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
};

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

function productImages(product) {
  const images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (!images.length && product.image_url) {
    images.push(product.image_url);
  }

  return [...new Set(images)];
}

function revokeTemporaryImages() {
  selectedImages.forEach(item => {
    if (item.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }
  });
}

async function init() {
  try {
    const result = await client.auth.getSession();
    session = result.data.session;

    if (session) showDashboard();
  } catch (error) {
    notify(error.message);
  }
}

async function showDashboard() {
  const email = session?.user?.email || "";
  const idEl = $("adminIdentity");
  if (idEl) {
    idEl.textContent = email
      ? `TN.IMGNE / CONTROL ROOM · ${email}`
      : "TN.IMGNE / CONTROL ROOM";
  }

  const { data: adminRow, error: adminErr } = await client
    .from("admin_users")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (adminErr || !adminRow) {
    await client.auth.signOut();
    session = null;
    $("dashboard").hidden = true;
    $("loginPanel").hidden = false;
    $("loginMessage").textContent =
      `Akun ${email} tidak memiliki akses admin. Silakan login dengan officialtnimgne@gmail.com.`;
    return;
  }

  $("loginPanel").hidden = true;
  $("dashboard").hidden = false;
  loadAll();
}

$("loginForm").addEventListener("submit", async event => {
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
});

$("logout").addEventListener("click", async () => {
  await client.auth.signOut();
  location.reload();
});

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
                ${
                  images[0]
                    ? `<button type="button" class="table-image-open"
                         data-table-image="${esc(images[0])}">
                         <img src="${esc(images[0])}" alt="">
                       </button>`
                    : "—"
                }
                ${images.length > 1
                  ? `<small> +${images.length - 1} photos</small>`
                  : ""}
              </td>
              <td>${esc(product.name)}</td>
              <td>${esc(product.category)}</td>
              <td>${Number(product.price).toLocaleString("id-ID")}</td>
              <td>${product.stock}</td>
              <td>${product.is_active ? "VISIBLE" : "HIDDEN"}</td>
              <td>
                <div class="table-actions">
                  <button type="button"
                    onclick="editProduct('${esc(product.id)}')">EDIT</button>
                  <button type="button" class="danger"
                    onclick="deleteProduct('${esc(product.id)}')">DELETE</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

$("newProduct").addEventListener("click", () => openForm());

$("cancelProduct").addEventListener("click", () => {
  closeProductForm();
});

function closeProductForm() {
  const form = $("productForm");

  editingProductId = null;
  form.hidden = true;
  form.reset();
  form.elements.id.value = "";

  revokeTemporaryImages();
  selectedImages = [];

  $("imageFiles").value = "";
  renderImagePreview();
}

function openForm(product = null) {
  const form = $("productForm");

  revokeTemporaryImages();
  selectedImages = [];

  editingProductId = product ? product.id : null;
  form.reset();
  form.elements.id.value = editingProductId || "";
  $("imageFiles").value = "";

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
      } else if (key === "category" && value) {
        if (![...element.options].some(opt => opt.value === value)) {
          element.add(new Option(value, value));
        }
        element.value = value;
      } else if (key !== "image_url" && key !== "images") {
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

  form.hidden = false;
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
  await loadProducts();
};

/* =========================================
   MULTIPLE IMAGE SELECTION
========================================= */

function addImages(files) {
  const incoming = Array.from(files || []);

  if (!incoming.length) return;

  let added = 0;

  for (const file of incoming) {
    if (!file.type.startsWith("image/")) {
      notify(`${file.name}: file must be an image`);
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify(`${file.name}: maximum 5 MB per image`);
      continue;
    }

    const duplicate = selectedImages.some(item => {
      if (!item.file) return false;

      return (
        item.file.name === file.name &&
        item.file.size === file.size &&
        item.file.lastModified === file.lastModified
      );
    });

    if (duplicate) continue;

    const previewUrl = URL.createObjectURL(file);

    selectedImages.push({
      file,
      url: previewUrl,
      previewUrl,
      existing: false
    });

    added++;
  }

  renderImagePreview();

  if (added) {
    notify(`${added} photo added · Total ${selectedImages.length} photos`);
  }
}

$("chooseImages").addEventListener("click", () => {
  $("imageFiles").click();
});

$("imageFiles").addEventListener("change", event => {
  addImages(event.target.files);

  // Reset so the same file can be selected again after removal.
  event.target.value = "";
});

/* Drag and drop */

const dropZone = $("imageDropZone");

dropZone.addEventListener("click", () => {
  $("imageFiles").click();
});

dropZone.addEventListener("dragover", event => {
  event.preventDefault();
  dropZone.classList.add("drag-active");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-active");
});

dropZone.addEventListener("drop", event => {
  event.preventDefault();
  dropZone.classList.remove("drag-active");

  addImages(event.dataTransfer.files);
});

/* =========================================
   IMAGE PREVIEW
========================================= */

function renderImagePreview() {
  const wrap = $("imagePreview");

  if (!selectedImages.length) {
    wrap.innerHTML = `
      <p class="no-images">No photos selected yet.</p>
    `;
    return;
  }

  wrap.innerHTML = selectedImages.map((item, index) => `
    <div class="image-preview-item">

      <button
        type="button"
        class="image-preview-open"
        data-preview-index="${index}"
        aria-label="Open photo ${index + 1}"
      >
        <img src="${esc(item.url)}" alt="Product photo ${index + 1}">
        <span class="preview-zoom">VIEW ↗</span>
      </button>

      <small>
        ${index === 0 ? "COVER" : "PHOTO " + (index + 1)}
        ${item.existing ? " · SAVED" : " · NEW"}
      </small>

      <button
        type="button"
        class="image-remove"
        data-remove-index="${index}"
        aria-label="Remove photo ${index + 1}"
      >×</button>

    </div>
  `).join("");
}

$("imagePreview").addEventListener("click", event => {
  const removeButton = event.target.closest("[data-remove-index]");

  if (removeButton) {
    removeProductImage(Number(removeButton.dataset.removeIndex));
    return;
  }

  const previewButton = event.target.closest("[data-preview-index]");

  if (previewButton) {
    openAdminLightbox(Number(previewButton.dataset.previewIndex));
  }
});

function removeProductImage(index) {
  const item = selectedImages[index];

  if (!item) return;

  if (item.previewUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }

  selectedImages.splice(index, 1);

  renderImagePreview();
}

function openAdminLightbox(index) {
  if (!selectedImages.length) return;

  lightboxIndex = Math.max(
    0,
    Math.min(index, selectedImages.length - 1)
  );

  renderAdminLightbox();

  $("adminImageLightbox").classList.add("show");
  $("adminImageLightbox").setAttribute("aria-hidden", "false");
  document.body.classList.add("admin-lightbox-open");
}

function renderAdminLightbox() {
  const item = selectedImages[lightboxIndex];

  if (!item) return;

  $("adminLightboxImage").src = item.url;

  $("adminLightboxCount").textContent =
    `${lightboxIndex + 1} / ${selectedImages.length}`;

  const multiple = selectedImages.length > 1;

  $("adminLightboxPrev").hidden = !multiple;
  $("adminLightboxNext").hidden = !multiple;
}

function changeAdminLightbox(direction) {
  if (!selectedImages.length) return;

  lightboxIndex =
    (lightboxIndex + direction + selectedImages.length) %
    selectedImages.length;

  renderAdminLightbox();
}

function closeAdminLightbox() {
  $("adminImageLightbox").classList.remove("show");
  $("adminImageLightbox").setAttribute("aria-hidden", "true");
  $("adminLightboxImage").src = "";
  document.body.classList.remove("admin-lightbox-open");
}

$("adminLightboxClose").addEventListener("click", closeAdminLightbox);
$("adminLightboxPrev").addEventListener("click", () => changeAdminLightbox(-1));
$("adminLightboxNext").addEventListener("click", () => changeAdminLightbox(1));

$("adminImageLightbox").addEventListener("click", event => {
  if (event.target === $("adminImageLightbox")) {
    closeAdminLightbox();
  }
});

$("productTable").addEventListener("click", event => {
  const button = event.target.closest("[data-table-image]");

  if (!button) return;

  const url = button.dataset.tableImage;

  $("adminLightboxImage").src = url;
  $("adminLightboxCount").textContent = "PRODUCT COVER";
  $("adminLightboxPrev").hidden = true;
  $("adminLightboxNext").hidden = true;

  $("adminImageLightbox").classList.add("show");
  $("adminImageLightbox").setAttribute("aria-hidden", "false");
  document.body.classList.add("admin-lightbox-open");
});

document.addEventListener("keydown", event => {
  if (!$("adminImageLightbox").classList.contains("show")) return;

  if (event.key === "Escape") closeAdminLightbox();
  if (event.key === "ArrowRight") changeAdminLightbox(1);
  if (event.key === "ArrowLeft") changeAdminLightbox(-1);
});

/* =========================================
   SUPABASE STORAGE UPLOAD
========================================= */

async function optimizeProductImage(file) {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxEdge = 1200;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.84));
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

function makeUid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function uploadImage(file) {
  const prepared = await optimizeProductImage(file);
  const safeName = prepared.name.replace(/[^a-zA-Z0-9._-]/g, "-");

  const path =
    `products/${makeUid()}-${safeName}`;

  const result = await client.storage
    .from("product-images")
    .upload(path, prepared, {
      upsert: false,
      cacheControl: "31536000"
    });

  if (result.error) {
    throw result.error;
  }

  const publicResult = client.storage
    .from("product-images")
    .getPublicUrl(path);

  return publicResult.data.publicUrl;
}

/* =========================================
   SAVE PRODUCT
========================================= */

$("productForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);
  const id = editingProductId || String(data.get("id") || "").trim() || null;

  const button = form.querySelector('button[type="submit"]');
  const oldText = button.textContent;

  if (!selectedImages.length) {
    const confirmed = confirm(
      "This product has no photos. Save without a product image?"
    );

    if (!confirmed) return;
  }

  button.disabled = true;
  button.textContent = "UPLOADING PHOTOS...";

  try {
    const imageUrls = [];

    for (let index = 0; index < selectedImages.length; index++) {
      const item = selectedImages[index];

      if (item.existing) {
        imageUrls.push(item.url);
      } else if (item.file) {
        button.textContent =
          `UPLOADING ${index + 1}/${selectedImages.length}...`;

        const url = await uploadImage(item.file);
        imageUrls.push(url);
      }
    }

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

      // All product photos.
      images: imageUrls,

      // Backward compatibility with the existing store.
      image_url: imageUrls[0] || null
    };

    button.textContent = "SAVING PRODUCT...";

    const result = id
      ? await client.from("products").update(record).eq("id", id).select()
      : await client.from("products").insert(record).select();

    if (result.error) {
      throw result.error;
    }

    notify(
      `${id ? "Product updated" : "New product added"} successfully · ${imageUrls.length} photos`
    );

    closeProductForm();

    await loadProducts();

  } catch (error) {
    console.error("Product save error:", error);
    const msg = String(error?.message || "");
    if (msg.toLowerCase().includes("row-level security")) {
      notify("Akses admin ditolak. Silakan Logout lalu Login ulang dengan akun admin.");
    } else {
      notify(msg || "Could not save product");
    }

  } finally {
    button.disabled = false;
    button.textContent = oldText;
  }
});

/* =========================================
   ORDERS
========================================= */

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
              <small>${esc((order.items || []).map(item =>
                `${item.name} ×${item.quantity}`
              ).join(", "))}</small>
            </td>

            <td>
              ${esc(order.customer_name)}<br>
              ${esc(order.email)}<br>
              <small>${esc(order.phone)} · ${esc(order.city || "")} ${esc(order.postal_code || "")}</small><br>
              <small>${esc(order.shipping_method || "")} · Rp${Number(order.shipping_cost || 0).toLocaleString("id-ID")}</small>
            </td>

            <td>Rp${Number(order.total).toLocaleString("id-ID")}</td>

            <td>
              <select aria-label="Payment status" onchange="updatePaymentStatus('${esc(order.id)}',this.value)">
                <option value="pending" ${order.payment_status === "pending" ? "selected" : ""}>pending</option>
                <option value="settlement" ${order.payment_status === "settlement" || order.payment_status === "capture" ? "selected" : ""}>paid</option>
                <option value="cancelled" ${order.payment_status === "cancelled" ? "selected" : ""}>cancelled</option>
              </select>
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
              <button type="button" onclick="saveTracking('${esc(order.id)}')">SAVE</button>
            </td>

            <td>${new Date(order.created_at).toLocaleDateString("id-ID")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

window.updatePaymentStatus = async (id, value) => {
  const order = orders.find(o => String(o.id) === String(id));
  if (!order) return;

  const result = await client
    .from("orders")
    .update({ payment_status: value })
    .eq("id", id);

  if (result.error) {
    notify(result.error.message);
    return;
  }

  if (value === "settlement" && !order.stock_deducted) {
    for (const item of order.items || []) {
      const prod = products.find(p => String(p.id) === String(item.product_id));
      if (!prod) continue;
      const nextStock = Math.max(0, Number(prod.stock || 0) - Number(item.quantity || 0));
      await client.from("products").update({ stock: nextStock }).eq("id", prod.id);
    }
    await client.from("orders").update({ stock_deducted: true }).eq("id", id);
    await loadProducts();
  }

  notify("Payment status updated");
  loadOrders();
};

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

  if (value) update.fulfillment_status = "shipped";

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

$("refreshOrders").addEventListener("click", loadOrders);

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("productsTab").hidden =
      button.dataset.tab !== "productsTab";

    $("ordersTab").hidden =
      button.dataset.tab !== "ordersTab";
  });
});

function setupAdminInstallAndPwa() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("admin-sw.js").catch(() => {});
  }

  const isMacNative = navigator.userAgent.includes("TnImgneAdminMac");
  const isStandalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator?.standalone === true;

  let deferredPrompt = null;
  const installBtn = $("installAppBtn");
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    if (installBtn && !isMacNative && !isStandalone) {
      installBtn.hidden = false;
    }
  });

  installBtn?.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });

  const iosHint = $("iosInstallHint");
  const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const dismissed = (() => {
    try { return localStorage.getItem("tn_ios_hint_dismissed") === "1"; } catch { return false; }
  })();

  if (iosHint && isIos && !isStandalone && !isMacNative && !dismissed) {
    iosHint.hidden = false;
  }

  $("dismissIosHint")?.addEventListener("click", () => {
    if (iosHint) iosHint.hidden = true;
    try { localStorage.setItem("tn_ios_hint_dismissed", "1"); } catch {}
  });
}

setupAdminInstallAndPwa();
init();
