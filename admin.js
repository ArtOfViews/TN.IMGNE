
const C = window.TN_CONFIG;
const client = window.supabase.createClient(
  C.SUPABASE_URL,
  C.SUPABASE_ANON_KEY
);

let session = null;
let products = [];
let selectedImages = [];

const $ = id => document.getElementById(id);

const notify = message => {
  const toast = $("adminToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
};

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

const productImages = product => {
  const images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (!images.length && product.image_url) {
    images.push(product.image_url);
  }

  return [...new Set(images)];
};

// =============================
// LOGIN
// =============================

async function init() {
  const result = await client.auth.getSession();

  if (result.error) {
    console.error(result.error);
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

  const form = Object.fromEntries(
    new FormData(event.target)
  );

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

// =============================
// DASHBOARD
// =============================

async function loadAll() {
  // Hanya memuat produk.
  // Tidak ada permintaan ke tabel orders.
  $("statOrders").textContent = "—";
  $("statPaid").textContent = "—";

  await loadProducts();

  renderOrdersUnavailable();
}

async function loadProducts() {
  const result = await client
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) {
    notify("Product loading error: " + result.error.message);
    console.error(result.error);
    return;
  }

  products = result.data || [];

  $("statProducts").textContent = products.length;

  $("statLow").textContent = products.filter(
    product => Number(product.stock) <= 5
  ).length;

  renderProducts();
}

// =============================
// PRODUCT TABLE
// =============================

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
              <td>${Number(product.stock)}</td>
              <td>${product.is_active ? "VISIBLE" : "HIDDEN"}</td>

              <td>
                <div class="table-actions">
                  <button
                    type="button"
                    onclick="editProduct('${esc(product.id)}')"
                  >EDIT</button>

                  <button
                    type="button"
                    class="danger"
                    onclick="deleteProduct('${esc(product.id)}')"
                  >DELETE</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

// =============================
// PRODUCT FORM
// =============================

$("newProduct").onclick = () => openForm();

$("cancelProduct").onclick = () => {
  const form = $("productForm");

  form.hidden = true;
  form.reset();

  clearSelectedImages();
  renderImagePreview();
};

function openForm(product) {
  const form = $("productForm");

  form.hidden = false;
  form.reset();

  $("formTitle").textContent = product
    ? "EDIT PRODUCT"
    : "ADD PRODUCT";

  clearSelectedImages();

  if (product) {
    selectedImages = productImages(product).map(url => ({
      url,
      existing: true
    }));

    for (const [key, value] of Object.entries(product)) {
      const field = form.elements[key];

      if (!field) continue;

      if (key === "sizes" || key === "colors") {
        field.value = (value || []).join(", ");
      } else if (key === "is_active") {
        field.checked = !!value;
      } else if (key !== "image_url" && key !== "images") {
        field.value = value ?? "";
      }
    }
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
  await loadProducts();
};

// =============================
// MULTIPLE IMAGE UPLOAD
// =============================

function clearSelectedImages() {
  selectedImages.forEach(item => {
    if (item.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }
  });

  selectedImages = [];
}

function addSelectedImages(files) {
  for (const file of Array.from(files || [])) {
    if (!file.type.startsWith("image/")) {
      notify("Please select image files only");
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify(file.name + ": maximum 5 MB per image");
      continue;
    }

    const duplicate = selectedImages.some(item =>
      item.file &&
      item.file.name === file.name &&
      item.file.size === file.size &&
      item.file.lastModified === file.lastModified
    );

    if (duplicate) continue;

    const previewUrl = URL.createObjectURL(file);

    selectedImages.push({
      file,
      url: previewUrl,
      previewUrl,
      existing: false
    });
  }

  renderImagePreview();
}

function renderImagePreview() {
  const wrap = $("imagePreview");
  if (!wrap) return;

  wrap.innerHTML = selectedImages.map((item, index) => `
    <div class="image-preview-item">
      <img
        src="${esc(item.url)}"
        alt="Product photo ${index + 1}"
        onclick="openAdminImage(${index})"
        style="cursor:zoom-in"
      >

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

window.openAdminImage = index => {
  const item = selectedImages[index];
  if (!item) return;

  let lightbox = $("adminImageLightbox");

  if (!lightbox) {
    lightbox = document.createElement("div");
    lightbox.id = "adminImageLightbox";

    lightbox.style.cssText = `
      position:fixed;
      inset:0;
      z-index:99999;
      background:rgba(0,0,0,.94);
      display:none;
      align-items:center;
      justify-content:center;
      padding:30px;
    `;

    lightbox.innerHTML = `
      <button
        type="button"
        id="adminImageClose"
        style="position:absolute;top:20px;right:25px;font-size:38px;color:white;background:none;border:0;cursor:pointer"
      >×</button>

      <button
        type="button"
        id="adminImagePrev"
        style="position:absolute;left:20px;font-size:42px;color:white;background:none;border:0;cursor:pointer"
      >‹</button>

      <img
        id="adminImageFull"
        style="max-width:90%;max-height:85vh;object-fit:contain"
      >

      <button
        type="button"
        id="adminImageNext"
        style="position:absolute;right:20px;font-size:42px;color:white;background:none;border:0;cursor:pointer"
      >›</button>
    `;

    document.body.appendChild(lightbox);

    $("adminImageClose").onclick = () => {
      lightbox.style.display = "none";
    };

    $("adminImagePrev").onclick = () => {
      window.openAdminImage(
        (window.adminImageIndex - 1 + selectedImages.length) %
        selectedImages.length
      );
    };

    $("adminImageNext").onclick = () => {
      window.openAdminImage(
        (window.adminImageIndex + 1) % selectedImages.length
      );
    };

    lightbox.onclick = event => {
      if (event.target === lightbox) {
        lightbox.style.display = "none";
      }
    };
  }

  window.adminImageIndex = index;
  $("adminImageFull").src = item.url;
  lightbox.style.display = "flex";
}

const imageInput = $("imageFiles");

imageInput.addEventListener("change", event => {
  addSelectedImages(event.target.files);

  // Reset agar file yang sama dapat dipilih kembali.
  event.target.value = "";
});

// =============================
// SUPABASE STORAGE
// =============================

async function uploadImage(file) {
  const safeName = file.name.replace(
    /[^a-zA-Z0-9._-]/g,
    "-"
  );

  const path = `products/${crypto.randomUUID()}-${safeName}`;

  const upload = await client.storage
    .from("product-images")
    .upload(path, file, {
      upsert: false,
      cacheControl: "31536000"
    });

  if (upload.error) throw upload.error;

  const publicUrl = client.storage
    .from("product-images")
    .getPublicUrl(path);

  return publicUrl.data.publicUrl;
}

// =============================
// SAVE PRODUCT
// =============================

$("productForm").onsubmit = async event => {
  event.preventDefault();

  const form = event.target;
  const data = new FormData(form);
  const id = data.get("id");

  const button =
    form.querySelector('button[type="submit"]') ||
    form.querySelector(".acid-btn");

  const oldText = button.textContent;

  button.disabled = true;
  button.textContent = "SAVING...";

  try {
    const imageUrls = [];

    for (const item of selectedImages) {
      if (item.existing) {
        imageUrls.push(item.url);
      } else if (item.file) {
        const url = await uploadImage(item.file);
        imageUrls.push(url);
      }
    }

    const record = {
      name: data.get("name").trim(),
      category: data.get("category"),
      price: Number(data.get("price")),
      stock: Number(data.get("stock")),
      sizes: data.get("sizes")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean),
      colors: data.get("colors")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean),
      tag: data.get("tag"),
      code: data.get("code"),
      description: data.get("description"),
      is_active: form.elements.is_active.checked,
      images: imageUrls,
      image_url: imageUrls[0] || null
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
    console.error(error);
    notify(error.message || "Could not save product");

  } finally {
    button.disabled = false;
    button.textContent = oldText;
  }
};

// =============================
// ORDERS TEMPORARILY DISABLED
// =============================

function renderOrdersUnavailable() {
  const table = $("ordersTable");

  if (table) {
    table.innerHTML = `
      <div style="padding:25px;text-align:center">
        <h3>ORDERS NOT CONFIGURED</h3>
        <p>
          The orders database table has not been configured yet.
          Product management and image uploads are available.
        </p>
      </div>
    `;
  }
}

$("refreshOrders").onclick = () => {
  renderOrdersUnavailable();
};

// =============================
// TAB NAVIGATION
// =============================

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
