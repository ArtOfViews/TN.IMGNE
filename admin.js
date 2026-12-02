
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
  setTimeout(() => toast.classList.remove("show"), 3500);
};

function getProductImages(product) {
  let images = product?.images;

  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [];
    }
  }

  if (Array.isArray(images) && images.length) {
    return images.filter(Boolean);
  }

  return product?.image_url ? [product.image_url] : [];
}

function init() {
  client.auth.getSession().then(result => {
    session = result.data.session;
    if (session) showDashboard();
  });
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
  await Promise.all([loadProducts(), loadOrders()]);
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
  $("statLow").textContent = products.filter(p => p.stock <= 5).length;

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
        ${products.map(p => {
          const images = getProductImages(p);
          return `
            <tr>
              <td>
                ${images.length
                  ? `<img src="${images[0]}" alt="${p.name}">`
                  : "—"}
                ${images.length > 1
                  ? `<small>+${images.length - 1} photos</small>`
                  : ""}
              </td>
              <td>${p.name}</td>
              <td>${p.category}</td>
              <td>${Number(p.price).toLocaleString("id-ID")}</td>
              <td>${p.stock}</td>
              <td>${p.is_active ? "VISIBLE" : "HIDDEN"}</td>
              <td>
                <div class="table-actions">
                  <button onclick="editProduct('${p.id}')">EDIT</button>
                  <button class="danger" onclick="deleteProduct('${p.id}')">DELETE</button>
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
  selectedImages = [];
  $("imagePreview").innerHTML = "";
};

function openForm(product) {
  const form = $("productForm");

  form.hidden = false;
  form.reset();

  selectedImages = [];
  $("imageFiles").value = "";
  $("imagePreview").innerHTML = "";

  $("formTitle").textContent = product ? "EDIT PRODUCT" : "ADD PRODUCT";

  if (product) {
    for (const [key, value] of Object.entries(product)) {
      const element = form.elements[key];

      if (!element) continue;

      if (key === "sizes" || key === "colors") {
        element.value = (value || []).join(", ");
      } else if (key === "is_active") {
        element.checked = value;
      } else if (key !== "image_url" && key !== "images") {
        element.value = value ?? "";
      }
    }

    selectedImages = getProductImages(product).map(url => ({
      url,
      existing: true
    }));
  } else {
    form.elements.is_active.checked = true;
  }

  renderImagePreview();
  form.scrollIntoView({ behavior: "smooth" });
}

window.editProduct = id => {
  openForm(products.find(product => product.id === id));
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

/* MULTIPLE IMAGE SELECTION */

$("imageFiles").onchange = event => {
  const files = Array.from(event.target.files || []);

  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;

    if (file.size > 5 * 1024 * 1024) {
      notify(`${file.name} melebihi batas 5 MB`);
      continue;
    }

    selectedImages.push({
      file,
      url: URL.createObjectURL(file),
      existing: false
    });
  }

  // Reset input supaya pengguna bisa memilih foto lagi.
  // Foto yang sudah dipilih tetap tersimpan di selectedImages.
  event.target.value = "";

  renderImagePreview();
};

function renderImagePreview() {
  const container = $("imagePreview");
  container.innerHTML = "";

  selectedImages.forEach((image, index) => {
    const item = document.createElement("div");
    item.className = "image-preview-item";

    const img = document.createElement("img");
    img.src = image.url;
    img.alt = `Product image ${index + 1}`;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "image-remove";
    remove.textContent = "×";
    remove.title = "Remove image";

    remove.onclick = () => {
      if (!image.existing && image.url.startsWith("blob:")) {
        URL.revokeObjectURL(image.url);
      }

      selectedImages.splice(index, 1);
      renderImagePreview();
    };

    const label = document.createElement("small");
    label.textContent = index === 0 ? "COVER IMAGE" : `IMAGE ${index + 1}`;

    item.append(img, remove, label);
    container.appendChild(item);
  });
}

/* UPLOAD IMAGE TO SUPABASE */

async function uploadImage(file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${crypto.randomUUID()}-${safeName}`;

  const result = await client.storage
    .from("product-images")
    .upload(path, file, { upsert: false });

  if (result.error) {
    throw result.error;
  }

  return client.storage
    .from("product-images")
    .getPublicUrl(path).data.publicUrl;
}

/* SAVE PRODUCT WITH ALL IMAGES */

$("productForm").onsubmit = async event => {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);
  const id = data.get("id");
  const saveButton = form.querySelector('button[type="submit"], button:not([type])');

  if (saveButton) {
    saveButton.disabled = true;
    saveButton.textContent = "SAVING...";
  }

  try {
    const imageUrls = [];

    for (const image of selectedImages) {
      if (image.existing) {
        imageUrls.push(image.url);
      } else if (image.file) {
        const uploadedUrl = await uploadImage(image.file);
        imageUrls.push(uploadedUrl);
      }
    }

    const record = {
      name: data.get("name"),
      category: data.get("category"),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),
      sizes: (data.get("sizes") || "")
        .split(",").map(x => x.trim()).filter(Boolean),
      colors: (data.get("colors") || "")
        .split(",").map(x => x.trim()).filter(Boolean),
      tag: data.get("tag"),
      code: data.get("code"),
      description: data.get("description"),
      is_active: form.elements.is_active.checked,

      // Semua foto disimpan di kolom images.
      images: imageUrls,

      // Foto pertama menjadi foto utama.
      image_url: imageUrls[0] || null
    };

    const result = id
      ? await client.from("products").update(record).eq("id", id)
      : await client.from("products").insert(record);

    if (result.error) {
      throw result.error;
    }

    selectedImages.forEach(image => {
      if (!image.existing && image.url.startsWith("blob:")) {
        URL.revokeObjectURL(image.url);
      }
    });

    selectedImages = [];

    notify("Product saved successfully");

    form.hidden = true;
    form.reset();

    await loadProducts();

  } catch (error) {
    console.error("Product save error:", error);
    notify("Save failed: " + (error.message || "Unknown error"));

  } finally {
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.textContent = "SAVE PRODUCT";
    }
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

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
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
              <small>${esc(order.phone)} · ${esc(order.city || "")}</small>
            </td>
            <td>Rp${Number(order.total).toLocaleString("id-ID")}</td>
            <td>
              ${esc(order.payment_status || "pending")}<br>
              <small>${esc(order.payment_type || "")}</small>
            </td>
            <td>
              <select onchange="updateFulfillment('${order.id}',this.value)">
                <option value="new" ${order.fulfillment_status === "new" ? "selected" : ""}>new</option>
                <option value="processing" ${order.fulfillment_status === "processing" ? "selected" : ""}>processing</option>
                <option value="shipped" ${order.fulfillment_status === "shipped" ? "selected" : ""}>shipped</option>
                <option value="completed" ${order.fulfillment_status === "completed" ? "selected" : ""}>completed</option>
                <option value="cancelled" ${order.fulfillment_status === "cancelled" ? "selected" : ""}>cancelled</option>
              </select>
            </td>
            <td>
              <input id="track-${order.id}"
                value="${esc(order.tracking_number || "")}"
                placeholder="Resi / tracking"
                style="min-width:135px">
              <button onclick="saveTracking('${order.id}')">SAVE</button>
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
