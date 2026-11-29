/* TN.IMGNE storefront
   Reliable inventory loading, stock display and cart validation.
*/
const cfg = window.TN_CONFIG || {};
const $ = (id) => document.getElementById(id);

let sb = null;
let inventory = [];
let activeFilter = "All";
let isLoadingProducts = false;
let lastProductsLoad = 0;
let productsChannel = null;

try {
  if (
    window.supabase?.createClient &&
    typeof cfg.SUPABASE_URL === "string" &&
    cfg.SUPABASE_URL.startsWith("https://") &&
    typeof cfg.SUPABASE_ANON_KEY === "string" &&
    cfg.SUPABASE_ANON_KEY.length > 10
  ) {
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }
} catch (error) {
  console.error("[Tn.Imgne] Supabase initialization failed:", error);
}

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("tn_cart") || "[]");
    return Array.isArray(saved)
      ? saved.filter((line) => line && line.id != null && Number(line.qty) > 0)
          .map((line) => ({ ...line, qty: Math.floor(Number(line.qty)) }))
      : [];
  } catch {
    return [];
  }
}

let cart = readCart();

const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

function toast(message) {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  window.setTimeout(() => el.classList.remove("show"), 2600);
}

function setProductsMessage(message, showRetry = false) {
  const container = $("products");
  if (!container) return;
  container.innerHTML = `<div class="inventory-message"><p class="loading">${escapeHTML(message)}</p>${
    showRetry ? '<button class="add-btn" type="button" data-retry-products>TRY AGAIN ↻</button>' : ""
  }</div>`;
}

function normalizeProduct(product) {
  return {
    ...product,
    id: String(product.id),
    name: String(product.name || "Untitled product"),
    category: String(product.category || ""),
    description: String(product.description || ""),
    tag: String(product.tag || ""),
    code: String(product.code || ""),
    price: Number(product.price) || 0,
    stock: Math.max(0, Math.floor(Number(product.stock) || 0)),
    sizes: Array.isArray(product.sizes) && product.sizes.length ? product.sizes : ["One Size"],
    colors: Array.isArray(product.colors) && product.colors.length ? product.colors : ["Default"]
  };
}

async function loadProducts({ force = false } = {}) {
  if (isLoadingProducts) return;
  if (!sb) {
    setProductsMessage("Inventory connection is not configured. Please contact the store.", true);
    return;
  }

  isLoadingProducts = true;
  if (!inventory.length) setProductsMessage("Loading inventory...");

  try {
    const { data, error } = await sb
      .from("products")
      .select("id,name,category,price,stock,description,tag,sizes,colors,image_url,code,is_active,created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Unexpected inventory response.");

    inventory = data.map(normalizeProduct);
    lastProductsLoad = Date.now();
    renderProducts();
    syncCartWithInventory();
  } catch (error) {
    console.error("[Tn.Imgne] Could not load inventory:", error);
    if (inventory.length) {
      renderProducts();
      toast("Inventory could not refresh. Showing the last loaded data.");
    } else {
      setProductsMessage("Products could not be loaded. Check your connection and try again.", true);
    }
  } finally {
    isLoadingProducts = false;
  }
}

function resolveProductImage(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^(https?:)?\/\//i.test(raw) || /^(data|blob):/i.test(raw)) {
    return raw.startsWith("//") ? `${window.location.protocol}${raw}` : raw;
  }
  if (!sb) return "";
  // Also support older rows that stored only the Storage object path.
  const path = raw.replace(/^\/?product-images\//, "").replace(/^\/+/, "");
  try {
    return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl || "";
  } catch (error) {
    console.warn("[Tn.Imgne] Invalid product image path:", error);
    return "";
  }
}

function productArt(product) {
  const label = escapeHTML(product.code || product.name.split(" ")[0]);
  return `<div class="product-art">${label}<small>TN.IMGNE / OBJECT</small></div>`;
}

function renderProducts() {
  const container = $("products");
  if (!container) return;

  const list = inventory.filter((product) =>
    activeFilter === "All" || product.category === activeFilter
  );

  if (!list.length) {
    container.innerHTML = '<p class="loading">No products in this collection yet.</p>';
    return;
  }

  container.innerHTML = list.map((product) => {
    const imageUrl = resolveProductImage(product.image_url);
    const image = imageUrl
      ? `<button class="product-image-button" type="button" data-preview-image="${escapeHTML(imageUrl)}" data-preview-name="${escapeHTML(product.name)}" aria-label="Preview ${escapeHTML(product.name)}"><img src="${escapeHTML(imageUrl)}" alt="${escapeHTML(product.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-product-image></button>`
      : productArt(product);
    const stockLabel = product.stock > 0
      ? `STOCK: ${product.stock}`
      : "OUT OF STOCK";

    return `
      <article class="product-card" data-product-card="${escapeHTML(product.id)}">
        <div class="product-photo">
          ${image}
          ${product.tag ? `<span class="tag">${escapeHTML(product.tag)}</span>` : ""}
        </div>
        <div class="product-detail">
          <div>
            <h3>${escapeHTML(product.name)}</h3>
            <p>${escapeHTML(product.description)}${product.description ? " · " : ""}${escapeHTML(product.category.toUpperCase())}</p>
          </div>
          <span class="price">${rupiah(product.price)}</span>
        </div>
        <p class="product-stock" aria-live="polite">${stockLabel}</p>
        <button class="add-btn" type="button" data-add-product="${escapeHTML(product.id)}" ${product.stock < 1 ? "disabled" : ""}>
          ${product.stock > 0 ? "ADD TO BAG +" : "OUT OF STOCK"}
        </button>
      </article>`;
  }).join("");
}

function findProduct(id) {
  return inventory.find((product) => String(product.id) === String(id)) || null;
}

function syncCartWithInventory() {
  cart = cart.filter((line) => {
    const product = findProduct(line.id);
    if (!product || product.stock < 1) return false;
    line.qty = Math.min(line.qty, product.stock);
    return line.qty > 0;
  });
  saveCart();
}

function saveCart() {
  try {
    localStorage.setItem("tn_cart", JSON.stringify(cart));
  } catch (error) {
    console.warn("[Tn.Imgne] Could not save cart:", error);
  }
  renderCart();
}

function addToCart(id) {
  const product = findProduct(id);
  if (!product || product.stock < 1) return toast("Product is out of stock");

  const line = cart.find((item) => String(item.id) === String(id));
  if (line) {
    if (line.qty >= product.stock) return toast("Maximum available stock reached");
    line.qty += 1;
  } else {
    cart.push({
      id: product.id,
      qty: 1,
      size: product.sizes[0],
      color: product.colors[0]
    });
  }
  saveCart();
  toast("Added to your bag");
}

function cartProduct(line) {
  return findProduct(line.id);
}

function renderCart() {
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = cart.reduce((sum, line) => {
    const product = cartProduct(line);
    return sum + (product ? product.price * line.qty : 0);
  }, 0);

  if ($("cartCount")) $("cartCount").textContent = count;
  if ($("drawerCount")) $("drawerCount").textContent = count;
  if ($("cartSubtotal")) $("cartSubtotal").textContent = rupiah(subtotal);

  if ($("cartItems")) {
    $("cartItems").innerHTML = cart.map((line, index) => {
      const product = cartProduct(line);
      if (!product) return "";
      return `
        <div class="cart-row">
          <div>
            <strong>${escapeHTML(product.name)}</strong>
            <small>${rupiah(product.price)} · ${escapeHTML(line.size)} · ${escapeHTML(line.color)}</small>
            <div class="qty">
              <button type="button" data-change-qty="${index}" data-delta="-1">−</button>
              ${line.qty}
              <button type="button" data-change-qty="${index}" data-delta="1">+</button>
            </div>
          </div>
          <button class="close" type="button" data-remove-line="${index}" aria-label="Remove item">×</button>
        </div>`;
    }).join("") || "<p class='loading'>Your bag is empty.</p>";
  }
}

function changeQty(index, delta) {
  const line = cart[index];
  if (!line) return;
  const product = cartProduct(line);
  if (!product) {
    cart.splice(index, 1);
    return saveCart();
  }
  const nextQty = line.qty + delta;
  if (nextQty > product.stock) return toast("Maximum available stock reached");
  if (nextQty <= 0) cart.splice(index, 1);
  else line.qty = nextQty;
  saveCart();
}

function removeLine(index) {
  cart.splice(index, 1);
  saveCart();
}

const overlay = $("overlay");
const drawer = $("cartDrawer");
const modal = $("checkoutModal");

function openDrawer() {
  overlay?.classList.add("show");
  drawer?.classList.add("show");
}
function closeAll() {
  overlay?.classList.remove("show");
  drawer?.classList.remove("show");
  modal?.classList.remove("show");
}

$("openCart")?.addEventListener("click", openDrawer);
document.querySelectorAll("[data-close]").forEach((element) => element.addEventListener("click", closeAll));
overlay?.addEventListener("click", closeAll);
$("checkoutStart")?.addEventListener("click", () => {
  if (!cart.length) return toast("Your bag is empty");
  drawer?.classList.remove("show");
  modal?.classList.add("show");
  renderCheckout();
});
document.querySelector("[data-checkout-close]")?.addEventListener("click", closeAll);

function shippingValue() {
  return ({ REGULAR: 20000, EXPRESS: 35000, PICKUP: 0 })[$("shipping")?.value] ?? 0;
}

function renderCheckout() {
  const validLines = cart.map((line) => ({ line, product: cartProduct(line) }))
    .filter((item) => item.product);
  const subtotal = validLines.reduce((sum, item) => sum + item.product.price * item.line.qty, 0);
  const shipping = shippingValue();

  $("checkoutLines").innerHTML = validLines.map(({ line, product }) =>
    `<div class="checkout-line"><span>${escapeHTML(product.name)} × ${line.qty}</span><b>${rupiah(product.price * line.qty)}</b></div>`
  ).join("");
  $("checkoutSubtotal").textContent = rupiah(subtotal);
  $("shippingCost").textContent = rupiah(shipping);
  $("checkoutTotal").textContent = rupiah(subtotal + shipping);
}

$("shipping")?.addEventListener("change", renderCheckout);

$("checkoutForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!cart.length) return toast("Your bag is empty");
  if (!sb) return toast("Store connection is unavailable.");

  const button = $("payButton");
  const form = Object.fromEntries(new FormData(event.target));
  button.disabled = true;
  button.textContent = "CHECKING STOCK...";

  try {
    // Recheck stock immediately before requesting payment.
    const { data, error } = await sb
      .from("products")
      .select("id,stock,is_active")
      .in("id", cart.map((line) => line.id));
    if (error) throw error;

    const current = new Map((data || []).map((product) => [String(product.id), product]));
    for (const line of cart) {
      const product = current.get(String(line.id));
      if (!product || !product.is_active || Number(product.stock) < line.qty) {
        throw new Error("Some products are no longer available in the requested quantity. Please refresh your bag.");
      }
    }

    button.textContent = "CREATING PAYMENT...";
    const { data: authData, error: authError } = await sb.auth.getSession();
    if (authError) throw authError;

    const response = await fetch("/.netlify/functions/create-payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${authData.session?.access_token || ""}`
      },
      body: JSON.stringify({
        customer: form,
        items: cart.map((line) => ({
          product_id: line.id,
          quantity: line.qty,
          size: line.size,
          color: line.color
        })),
        shipping_cost: shippingValue()
      })
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Payment could not be created");
    if (!result.redirect_url) throw new Error("Payment URL is missing");

    window.location.href = result.redirect_url;
  } catch (error) {
    console.error("[Tn.Imgne] Checkout failed:", error);
    toast(error.message || "Checkout failed. Please try again.");
  } finally {
    button.disabled = false;
    button.textContent = "CONTINUE TO PAYMENT ↗";
  }
});

function openImagePreview(src, name) {
  const modal = $("imagePreviewModal");
  const image = $("imagePreviewFull");
  const title = $("imagePreviewTitle");
  if (!modal || !image || !src) return;
  image.src = src;
  image.alt = name || "Product image";
  if (title) title.textContent = name || "PRODUCT PREVIEW";
  modal.hidden = false;
  document.body.classList.add("image-preview-open");
  $("imagePreviewClose")?.focus();
}

function closeImagePreview() {
  const modal = $("imagePreviewModal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  $("imagePreviewFull").removeAttribute("src");
  document.body.classList.remove("image-preview-open");
}

$("imagePreviewClose")?.addEventListener("click", closeImagePreview);
$("imagePreviewModal")?.addEventListener("click", (event) => {
  if (event.target === $("imagePreviewModal")) closeImagePreview();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeImagePreview();
});

// Replace broken remote images with a clear, styled fallback instead of a broken icon.
$("products")?.addEventListener("error", (event) => {
  const image = event.target.closest("img[data-product-image]");
  if (!image) return;
  const button = image.closest("[data-preview-image]");
  if (button) {
    const fallback = document.createElement("div");
    fallback.className = "product-art product-image-error";
    fallback.textContent = "IMAGE UNAVAILABLE";
    button.replaceWith(fallback);
  }
}, true);

$("products")?.addEventListener("click", (event) => {
  const previewButton = event.target.closest("[data-preview-image]");
  if (previewButton) {
    openImagePreview(previewButton.dataset.previewImage, previewButton.dataset.previewName);
    return;
  }
  if (event.target.closest("[data-retry-products]")) {
    loadProducts({ force: true });
    return;
  }
  const addButton = event.target.closest("[data-add-product]");
  if (addButton) addToCart(addButton.dataset.addProduct);

  const qtyButton = event.target.closest("[data-change-qty]");
  if (qtyButton) changeQty(Number(qtyButton.dataset.changeQty), Number(qtyButton.dataset.delta));

  const removeButton = event.target.closest("[data-remove-line]");
  if (removeButton) removeLine(Number(removeButton.dataset.removeLine));
});

$("filters")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach((item) =>
    item.classList.toggle("active", item === button)
  );
  renderProducts();
});

document.querySelectorAll("[data-collection]").forEach((link) => {
  link.addEventListener("click", () => {
    activeFilter = link.dataset.collection;
    document.querySelectorAll(".filter").forEach((button) =>
      button.classList.toggle("active", button.dataset.filter === activeFilter)
    );
    renderProducts();
  });
});

$("hamb")?.addEventListener("click", () => $("nav")?.classList.toggle("open"));

if ($("chatFloat")) {
  $("chatFloat").href = `https://wa.me/${cfg.WHATSAPP_NUMBER || ""}?text=${encodeURIComponent("Halo Tn.Imgne, saya ingin bertanya tentang produk.")}`;
}
if ($("igLink")) $("igLink").href = cfg.INSTAGRAM_URL || "#";
if ($("footerIg")) $("footerIg").href = cfg.INSTAGRAM_URL || "#";

// Refresh stale inventory when a visitor returns to the tab or reopens the page.
window.addEventListener("pageshow", () => {
  if (Date.now() - lastProductsLoad > 30000) loadProducts();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - lastProductsLoad > 30000) loadProducts();
});

// Live updates when admin changes products or stock in Supabase.
if (sb) {
  productsChannel = sb
    .channel("public-products-inventory")
    .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
      loadProducts({ force: true });
    })
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR") {
        console.warn("[Tn.Imgne] Realtime subscription failed; periodic refresh remains available.");
      }
    });
}

loadProducts();
renderCart();
