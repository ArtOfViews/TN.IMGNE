
const cfg = window.TN_CONFIG;
const hasSupabase = Boolean(
  cfg?.SUPABASE_URL?.startsWith("https://") &&
  cfg?.SUPABASE_ANON_KEY &&
  !cfg.SUPABASE_URL.includes("YOUR-PROJECT")
);

const seed = [
  {id:"demo1",name:"SIGNAL / 001 TEE",category:"System Failure",price:185000,description:"Heavyweight oversized tee / Black",tag:"NEW DROP",sizes:["S","M","L","XL"],colors:["Black"],stock:20,image_url:"",images:[],code:"SIGNAL"},
  {id:"demo2",name:"NOISE THEORY TEE",category:"Earth in Distress",price:195000,description:"Graphic backprint / Washed black",tag:"LIMITED",sizes:["S","M","L","XL"],colors:["Washed Black"],stock:12,image_url:"",images:[],code:"NOISE"},
  {id:"demo3",name:"UNDERGROUND TEE",category:"Human Condition",price:185000,description:"Independent uniform / Black",tag:"CORE ITEM",sizes:["S","M","L","XL"],colors:["Black"],stock:15,image_url:"",images:[],code:"UGND"},
  {id:"demo4",name:"UTILITY DIVISION CAP",category:"System Failure",price:125000,description:"Structured cap / Adjustable",tag:"",sizes:["One Size"],colors:["Black"],stock:8,image_url:"",images:[],code:"UTILITY"},
  {id:"demo5",name:"DAILY STATIC TEE",category:"Daily Uniform",price:165000,description:"Minimal front mark / Charcoal",tag:"",sizes:["S","M","L","XL"],colors:["Charcoal"],stock:25,image_url:"",images:[],code:"STATIC"},
  {id:"demo6",name:"CHAOS DEPT. HOODIE",category:"Human Condition",price:325000,description:"Heavy fleece / Relaxed fit",tag:"COMING SOON",sizes:["M","L","XL"],colors:["Black"],stock:0,image_url:"",images:[],code:"CHAOS"}
];

let inventory = seed;
let cart = [];
let activeFilter = "All";
let activeProduct = null;
let activePhoto = 0;

const rupiah = n => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
}).format(n || 0);

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

const toast = t => {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = t;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2400);
};

function productImages(p) {
  const a = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  if (!a.length && p.image_url) a.push(p.image_url);
  return [...new Set(a)];
}

async function loadProducts() {
  if (hasSupabase) {
    try {
      const url = `${cfg.SUPABASE_URL}/rest/v1/products?select=*&is_active=eq.true&order=created_at.desc`;
      const res = await fetch(url, {
        headers: {
          apikey: cfg.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${cfg.SUPABASE_ANON_KEY}`
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) inventory = data;
    } catch (error) {
      console.error("Product loading error:", error);
    }
  }

  renderProducts();

  const id = new URLSearchParams(location.search).get("product");
  if (id) {
    const found = inventory.find(p => String(p.id) === id);
    if (found) openProduct(found, false);
  }
}

let productImageObserver = null;

function hydrateProductImages(force = false) {
  const imgs = document.querySelectorAll("#products img[data-src]");
  if (!imgs.length) return;

  if (force || !("IntersectionObserver" in window)) {
    imgs.forEach(img => {
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
    });
    return;
  }

  if (productImageObserver) productImageObserver.disconnect();
  productImageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const img = entry.target;
      if (img.dataset.src) {
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
      }
      observer.unobserve(img);
    });
  }, { rootMargin: "900px 0px" });

  imgs.forEach(img => productImageObserver.observe(img));
}

function renderProducts(forceImages = false) {
  const root = document.getElementById("products");
  if (!root) return;

  const list = inventory.filter(p =>
    activeFilter === "All" || p.category === activeFilter
  );

  root.innerHTML = list.map(p => {
    const imgs = productImages(p);
    const cover = imgs[0];

    return `
      <article class="product-card">
        <button type="button" class="product-open"
          data-product="${esc(p.id)}"
          aria-label="View ${esc(p.name)}">
          <div class="product-photo">
            ${cover
              ? `<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="${esc(cover)}" alt="${esc(p.name)}" width="400" height="390" decoding="async">`
              : `<div class="product-art">${esc(p.code || p.name.split(" ")[0])}<small>TN.IMGNE / OBJECT</small></div>`
            }
            ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ""}
            <span class="product-view-hint">VIEW PRODUCT ↗</span>
          </div>
        </button>
        <div class="product-detail">
          <div>
            <h3>${esc(p.name)}</h3>
            <p>${esc(p.description || "")} · ${esc((p.category || "").toUpperCase())}</p>
          </div>
          <span class="price">${rupiah(p.price)}</span>
        </div>
        <button class="add-btn" type="button"
          onclick="addToCart('${esc(p.id)}')">
          ${p.stock > 0 ? "ADD TO BAG +" : "OUT OF STOCK"}
        </button>
      </article>
    `;
  }).join("") || "<p class='loading'>No products in this collection yet.</p>";

  hydrateProductImages(forceImages);
}

function ensureProductModal() {
  if (document.getElementById("productModal")) return;

  document.body.insertAdjacentHTML("beforeend", `
    <section id="productModal" class="product-modal" aria-hidden="true">
      <button class="product-modal-backdrop" data-product-close aria-label="Close preview"></button>

      <div class="product-modal-panel" role="dialog" aria-modal="true" aria-label="Product preview">
        <button class="product-modal-close" data-product-close aria-label="Close">×</button>

        <div class="product-gallery">
          <button class="gallery-arrow gallery-prev" aria-label="Previous photo">‹</button>
          <img id="galleryMain" alt="Product image" role="button" tabindex="0">
          <button class="gallery-arrow gallery-next" aria-label="Next photo">›</button>
          <button class="gallery-fullscreen" type="button">⛶ FULL VIEW</button>
        </div>

        <div class="gallery-thumbs" id="galleryThumbs"></div>

        <div class="product-modal-info">
          <p class="eyebrow">TN.IMGNE / PRODUCT DETAIL</p>
          <h2 id="galleryName"></h2>
          <strong id="galleryPrice"></strong>
          <p id="galleryDescription"></p>
          <div class="gallery-actions">
            <button class="add-btn" id="galleryAdd" type="button">ADD TO BAG +</button>
            <button class="outline-btn" id="shareProduct" type="button">SHARE ↗</button>
          </div>
        </div>
      </div>
    </section>

    <div id="imageLightbox" class="image-lightbox" aria-hidden="true">
      <button class="lightbox-close" aria-label="Close full view">×</button>
      <button class="lightbox-prev" aria-label="Previous photo">‹</button>
      <img id="lightboxImage" alt="Full size product">
      <button class="lightbox-next" aria-label="Next photo">›</button>
      <div class="lightbox-count" id="lightboxCount"></div>
    </div>
  `);

  document.querySelectorAll("[data-product-close]").forEach(b =>
    b.addEventListener("click", closeProduct)
  );

  document.querySelector(".gallery-prev").onclick = () => changePhoto(-1);
  document.querySelector(".gallery-next").onclick = () => changePhoto(1);

  // FIX: Klik foto utama membuka fullscreen
  const mainImage = document.getElementById("galleryMain");
  mainImage.addEventListener("click", openLightbox);
  mainImage.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox();
    }
  });

  // Tombol FULL VIEW juga membuka fullscreen
  document.querySelector(".gallery-fullscreen").onclick = openLightbox;

  document.querySelector(".lightbox-close").onclick = closeLightbox;
  document.querySelector(".lightbox-prev").onclick = () => changePhoto(-1, true);
  document.querySelector(".lightbox-next").onclick = () => changePhoto(1, true);

  document.getElementById("galleryAdd").onclick = () => {
    if (activeProduct) addToCart(activeProduct.id);
  };

  document.getElementById("shareProduct").onclick = shareCurrentProduct;

  // Klik area gelap di luar foto untuk menutup fullscreen
  document.getElementById("imageLightbox").addEventListener("click", e => {
    if (e.target.id === "imageLightbox") closeLightbox();
  });

  document.addEventListener("keydown", e => {
    const light = document.getElementById("imageLightbox");
    const isLightboxOpen = light?.classList.contains("show");

    if (e.key === "Escape") {
      if (isLightboxOpen) closeLightbox();
      else closeProduct();
    }

    if (isLightboxOpen && e.key === "ArrowRight") changePhoto(1, true);
    if (isLightboxOpen && e.key === "ArrowLeft") changePhoto(-1, true);
  });

  document.getElementById("productModal").addEventListener("touchstart", e => {
    window.__galleryTouchX = e.changedTouches[0].screenX;
  }, { passive: true });

  document.getElementById("productModal").addEventListener("touchend", e => {
    const dx = e.changedTouches[0].screenX - (window.__galleryTouchX || 0);
    if (Math.abs(dx) > 45) changePhoto(dx < 0 ? 1 : -1);
  }, { passive: true });
}

function openProduct(p, push = true) {
  if (!p) return;

  ensureProductModal();
  activeProduct = p;
  activePhoto = 0;

  const imgs = productImages(p);

  document.getElementById("galleryName").textContent = p.name;
  document.getElementById("galleryPrice").textContent = rupiah(p.price);
  document.getElementById("galleryDescription").textContent = p.description || "";

  document.getElementById("galleryAdd").disabled = Number(p.stock) < 1;
  document.getElementById("galleryAdd").textContent =
    p.stock > 0 ? "ADD TO BAG +" : "OUT OF STOCK";

  document.getElementById("galleryThumbs").innerHTML = imgs.map((url, i) => `
    <button type="button"
      class="gallery-thumb ${i === 0 ? "active" : ""}"
      data-photo="${i}"
      aria-label="Photo ${i + 1}">
      <img src="${esc(url)}" alt="">
    </button>
  `).join("");

  document.querySelectorAll(".gallery-thumb").forEach(b => {
    b.onclick = () => {
      activePhoto = Number(b.dataset.photo);
      renderGallery();
    };
  });

  renderGallery();

  const modal = document.getElementById("productModal");
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");

  if (push) {
    const url = new URL(location.href);
    url.searchParams.set("product", p.id);
    history.pushState({ product: p.id }, "", url);
  }
}

function renderGallery() {
  if (!activeProduct) return;

  const imgs = productImages(activeProduct);
  const url = imgs[activePhoto] || "";

  const img = document.getElementById("galleryMain");
  const fullBtn = document.querySelector(".gallery-fullscreen");

  if (url) {
    img.hidden = false;
    img.src = url;
    img.alt = `${activeProduct.name} — photo ${activePhoto + 1}`;
    if (fullBtn) fullBtn.style.display = "inline-block";
  } else {
    img.hidden = true;
    img.removeAttribute("src");
    if (fullBtn) fullBtn.style.display = "none";
  }

  document.querySelectorAll(".gallery-thumb").forEach((b, i) => {
    b.classList.toggle("active", i === activePhoto);
  });

  const many = imgs.length > 1;

  document.querySelectorAll(".gallery-arrow").forEach(b => {
    b.style.display = many ? "grid" : "none";
  });

  document.querySelector(".gallery-thumbs").style.display =
    many ? "flex" : "none";

  const light = document.getElementById("imageLightbox");

  if (light?.classList.contains("show") && url) {
    document.getElementById("lightboxImage").src = url;
    document.getElementById("lightboxCount").textContent =
      `${activePhoto + 1} / ${imgs.length}`;
  }
}

function changePhoto(dir, fromLightbox = false) {
  if (!activeProduct) return;

  const n = productImages(activeProduct).length;
  if (n < 2) return;

  activePhoto = (activePhoto + dir + n) % n;
  renderGallery();
}

function closeProduct(updateUrl = true) {
  const modal = document.getElementById("productModal");
  if (!modal) return;

  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");

  closeLightbox();
  activeProduct = null;

  if (updateUrl && new URLSearchParams(location.search).has("product")) {
    const url = new URL(location.href);
    url.searchParams.delete("product");
    history.replaceState({}, "", url);
  }
}

function openLightbox() {
  if (!activeProduct) return;

  const imgs = productImages(activeProduct);
  if (!imgs.length) return;

  const light = document.getElementById("imageLightbox");
  if (!light) return;

  document.getElementById("lightboxImage").src = imgs[activePhoto] || imgs[0];
  document.getElementById("lightboxCount").textContent =
    `${activePhoto + 1} / ${imgs.length}`;

  const many = imgs.length > 1;
  document.querySelector(".lightbox-prev").style.display = many ? "grid" : "none";
  document.querySelector(".lightbox-next").style.display = many ? "grid" : "none";

  light.classList.add("show");
  light.setAttribute("aria-hidden", "false");
}

function closeLightbox() {
  const light = document.getElementById("imageLightbox");
  if (!light) return;

  light.classList.remove("show");
  light.setAttribute("aria-hidden", "true");
  document.getElementById("lightboxImage")?.removeAttribute("src");
}

async function shareCurrentProduct() {
  if (!activeProduct) return;

  const url = new URL(location.href);
  url.searchParams.set("product", activeProduct.id);

  try {
    if (navigator.share) {
      await navigator.share({ title: activeProduct.name, url: url.href });
    } else {
      await navigator.clipboard.writeText(url.href);
      toast("Product link copied");
    }
  } catch (e) {
    if (e.name !== "AbortError") toast("Unable to share link");
  }
}

document.getElementById("products")?.addEventListener("click", e => {
  const btn = e.target.closest("[data-product]");
  if (!btn) return;

  const p = inventory.find(x => String(x.id) === btn.dataset.product);
  openProduct(p);
});

window.addEventListener("popstate", () => {
  const id = new URLSearchParams(location.search).get("product");

  if (id) {
    const p = inventory.find(x => String(x.id) === id);
    if (p) openProduct(p, false);
  } else {
    closeProduct(false);
  }
});

function saveCart() {
  try {
    localStorage.setItem("tn_cart", JSON.stringify(cart));
  } catch (e) {}
  renderCart();
}

function addToCart(id) {
  const p = inventory.find(x => String(x.id) === String(id));
  if (!p || p.stock < 1) return toast("Product is out of stock");

  const line = cart.find(x => String(x.id) === String(id));

  if (line) line.qty = Math.min(line.qty + 1, p.stock);
  else cart.push({
    id: p.id,
    qty: 1,
    size: (p.sizes || ["One Size"])[0],
    color: (p.colors || ["Default"])[0]
  });

  saveCart();
  toast("Added to your bag");
}

function cartProduct(line) {
  return inventory.find(p => String(p.id) === String(line.id)) ||
    seed.find(p => String(p.id) === String(line.id));
}

function renderCart() {
  const count = cart.reduce((a, x) => a + x.qty, 0);
  const sub = cart.reduce((a, x) => a + (cartProduct(x)?.price || 0) * x.qty, 0);

  const cc = document.getElementById("cartCount");
  const dc = document.getElementById("drawerCount");
  const cs = document.getElementById("cartSubtotal");
  const ci = document.getElementById("cartItems");

  if (cc) cc.textContent = count;
  if (dc) dc.textContent = count;
  if (cs) cs.textContent = rupiah(sub);

  if (ci) {
    ci.innerHTML = cart.map((l, i) => {
      const p = cartProduct(l);
      return p ? `
        <div class="cart-row">
          <div>
            <strong>${esc(p.name)}</strong>
            <small>${rupiah(p.price)} · ${esc(l.size)} · ${esc(l.color)}</small>
            <div class="qty">
              <button type="button" onclick="changeQty(${i},-1)">−</button>
              ${l.qty}
              <button type="button" onclick="changeQty(${i},1)">+</button>
            </div>
          </div>
          <button class="close" type="button" onclick="removeLine(${i})">×</button>
        </div>
      ` : "";
    }).join("") || "<p class='loading'>Your bag is empty.</p>";
  }
}

function changeQty(i, d) {
  const p = cartProduct(cart[i]);
  if (!p) return;

  cart[i].qty = Math.max(0, Math.min(p.stock, cart[i].qty + d));
  if (!cart[i].qty) cart.splice(i, 1);

  saveCart();
}

function removeLine(i) {
  cart.splice(i, 1);
  saveCart();
}

const overlay = document.getElementById("overlay");
const drawer = document.getElementById("cartDrawer");
const modal = document.getElementById("checkoutModal");

function openDrawer() {
  overlay?.classList.add("show");
  drawer?.classList.add("show");
  drawer?.setAttribute("aria-hidden", "false");
  document.getElementById("openCart")?.setAttribute("aria-expanded", "true");
}

function closeAll() {
  overlay?.classList.remove("show");
  drawer?.classList.remove("show");
  drawer?.setAttribute("aria-hidden", "true");
  modal?.classList.remove("show");
  modal?.setAttribute("aria-hidden", "true");
  document.getElementById("openCart")?.setAttribute("aria-expanded", "false");
}

document.getElementById("openCart")?.addEventListener("click", openDrawer);
document.querySelectorAll("[data-close]").forEach(x => x.onclick = closeAll);
overlay?.addEventListener("click", closeAll);

document.getElementById("checkoutStart")?.addEventListener("click", () => {
  if (!cart.length) return toast("Your bag is empty");

  drawer?.classList.remove("show");
  drawer?.setAttribute("aria-hidden", "true");
  modal?.classList.add("show");
  modal?.setAttribute("aria-hidden", "false");
  renderCheckout();
});

document.querySelector("[data-checkout-close]")?.addEventListener("click", closeAll);

function shippingValue() {
  return {
    REGULAR: 20000,
    EXPRESS: 35000,
    PICKUP: 0
  }[document.getElementById("shipping")?.value] || 0;
}

async function copyTextValue(value, label) {
  const text = String(value || "").trim();
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error("clipboard fallback");
    }
    toast(`${label} copied`);
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.contentEditable = "true";
      ta.readOnly = false;
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "-9999px";
      ta.style.fontSize = "16px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      document.execCommand("copy");
      ta.remove();
      toast(`${label} copied`);
    } catch {
      toast("Unable to copy automatically");
    }
  }
}

function populatePaymentMethods() {
  const select = document.getElementById("paymentMethod");
  if (!select) return;
  const mp = cfg?.MANUAL_PAYMENT || {};
  const opts = [];
  if (mp.QRIS_IMAGE) opts.push(["QRIS", "QRIS (Scan / Save QR)"]);
  if (mp.BANK_ACCOUNT) opts.push(["BANK_TRANSFER", `Bank Transfer (${mp.BANK_NAME || "Bank"})`]);
  if (mp.GOPAY_NUMBER) opts.push(["GOPAY", mp.GOPAY_LABEL || "GoPay"]);
  if (!opts.length) {
    opts.push(["QRIS", "QRIS / Manual Transfer"]);
    opts.push(["BANK_TRANSFER", "Bank Transfer"]);
    opts.push(["GOPAY", "GoPay"]);
  }
  select.innerHTML = opts.map(([val, label]) =>
    `<option value="${esc(val)}">${esc(label)}</option>`
  ).join("");
}

function populateProvinces() {
  const select = document.getElementById("province");
  if (!select || select.options.length > 1) return;
  const list = window.TN_SHIPPING?.PROVINCE_ZONES || [];
  list.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.name;
    opt.textContent = item.name;
    select.appendChild(opt);
  });
}

function getCheckoutShippingItems() {
  return cart.map(l => {
    const p = cartProduct(l);
    return {
      product_id: l.id,
      name: p?.name || "Item",
      quantity: l.qty,
      size: l.size,
      color: l.color
    };
  });
}

function getCurrentShippingQuote() {
  const engine = window.TN_SHIPPING;
  const items = getCheckoutShippingItems();
  const courier = document.getElementById("courier")?.value || "JNT";
  const service = document.getElementById("service")?.value || "REGULER";
  const province = document.getElementById("province")?.value || "";
  const city = document.getElementById("city")?.value || "";
  const postalCode = document.getElementById("postal_code")?.value || "";

  if (!engine) {
    return { courier, service, weightKg: 1, cost: 0, eta: "-", label: "Select address", methodCode: courier };
  }
  return engine.calculateShipping({
    courier,
    service,
    province,
    city,
    postal_code: postalCode,
    items
  });
}

function updateServiceOptionLabels() {
  const engine = window.TN_SHIPPING;
  const courierEl = document.getElementById("courier");
  const serviceEl = document.getElementById("service");
  if (!engine || !courierEl || !serviceEl) return;

  const courier = courierEl.value;
  const province = document.getElementById("province")?.value || "";
  const city = document.getElementById("city")?.value || "";
  const postalCode = document.getElementById("postal_code")?.value || "";
  const items = getCheckoutShippingItems();

  if (courier === "PICKUP") {
    serviceEl.disabled = true;
    return;
  }

  serviceEl.disabled = false;
  const services = [
    ["REGULER", "Reguler"],
    ["EXPRESS", "Express"],
    ["CARGO", "Cargo (Min. 10 kg)"]
  ];

  services.forEach(([key, title], idx) => {
    const opt = serviceEl.options[idx];
    if (!opt) return;
    if (!province && !postalCode) {
      opt.textContent = title;
      return;
    }
    const q = engine.calculateShipping({
      courier,
      service: key,
      province,
      city,
      postal_code: postalCode,
      items
    });
    opt.textContent = `${title} — ${rupiah(q.cost)} (${q.eta})`;
  });
}

function updateCheckoutTotals() {
  updateServiceOptionLabels();
  const sub = cart.reduce((a, l) => a + (cartProduct(l)?.price || 0) * l.qty, 0);
  const province = document.getElementById("province")?.value || "";
  const courier = document.getElementById("courier")?.value || "JNT";
  const quote = getCurrentShippingQuote();
  const hasDestination = Boolean(province) || courier === "PICKUP";

  const weightEl = document.getElementById("shippingWeight");
  const labelEl = document.getElementById("shippingLabel");
  const quoteEl = document.getElementById("shippingQuote");

  if (weightEl) weightEl.textContent = `${quote.weightKg} kg`;

  if (hasDestination) {
    if (labelEl) labelEl.textContent = quote.methodCode;
    document.getElementById("shippingCost").textContent = rupiah(quote.cost);
    document.getElementById("checkoutTotal").textContent = rupiah(sub + quote.cost);
    if (quoteEl) quoteEl.textContent = `${quote.label} — ${rupiah(quote.cost)}`;
  } else {
    if (labelEl) labelEl.textContent = "Select province";
    document.getElementById("shippingCost").textContent = "Select province";
    document.getElementById("checkoutTotal").textContent = rupiah(sub);
    if (quoteEl) quoteEl.textContent = "Select your destination province to calculate national J&T / JNE rate.";
  }
}

function renderCheckout() {
  const formEl = document.getElementById("checkoutForm");
  const stepEl = document.getElementById("paymentStep");
  const titleEl = document.getElementById("checkoutTitle");
  const eyebrowEl = document.getElementById("checkoutEyebrow");
  if (formEl) formEl.hidden = false;
  if (stepEl) stepEl.hidden = true;
  if (titleEl) titleEl.textContent = "COMPLETE YOUR ORDER";
  if (eyebrowEl) eyebrowEl.innerHTML = "<span></span> SECURE CHECKOUT";

  populateProvinces();
  populatePaymentMethods();

  document.getElementById("checkoutLines").innerHTML = cart.map(l => {
    const p = cartProduct(l);
    return p ? `
      <div class="checkout-line">
        <span>${esc(p.name)} × ${l.qty}</span>
        <b>${rupiah(p.price * l.qty)}</b>
      </div>
    ` : "";
  }).join("");

  const sub = cart.reduce((a, l) => a + (cartProduct(l)?.price || 0) * l.qty, 0);
  document.getElementById("checkoutSubtotal").textContent = rupiah(sub);
  updateCheckoutTotals();
}

function showManualPayment(result, customer, orderedItems) {
  const formEl = document.getElementById("checkoutForm");
  const stepEl = document.getElementById("paymentStep");
  const titleEl = document.getElementById("checkoutTitle");
  const eyebrowEl = document.getElementById("checkoutEyebrow");
  if (formEl) formEl.hidden = true;
  if (stepEl) stepEl.hidden = false;
  if (titleEl) titleEl.textContent = "COMPLETE YOUR PAYMENT";
  if (eyebrowEl) eyebrowEl.innerHTML = "<span></span> ORDER CREATED · MANUAL PAYMENT";

  const orderCode = result.order_code || "-";
  const totalAmount = Number(result.total || 0);
  const chosenMethod = customer.payment_method || "BANK_TRANSFER";
  const mp = cfg?.MANUAL_PAYMENT || {};

  document.getElementById("payOrderCode").textContent = orderCode;
  document.getElementById("payTotalAmount").textContent = rupiah(totalAmount);

  document.getElementById("copyOrderCode").onclick = () =>
    copyTextValue(orderCode, "Order code");
  document.getElementById("copyTotalAmount").onclick = () =>
    copyTextValue(String(totalAmount), "Total amount");

  const channels = [];
  if (mp.QRIS_IMAGE) {
    channels.push(`
      <article class="payment-card ${chosenMethod === "QRIS" ? "is-selected" : ""}">
        <div>
          <small>QRIS PAYMENT</small>
          <strong>SCAN OR SAVE QRIS</strong>
          <p>${esc(mp.QRIS_NOTE || "Scan using GoPay, OVO, DANA, ShopeePay, or Mobile Banking.")}</p>
        </div>
        <div class="qris-frame">
          <img src="${esc(mp.QRIS_IMAGE)}" alt="TN.IMGNE QRIS QR Code" loading="eager">
        </div>
        <a class="acid-button full-button" href="${esc(mp.QRIS_IMAGE)}" download="TN-IMGNE-QRIS.png">SAVE / DOWNLOAD QRIS ↓</a>
      </article>
    `);
  }

  if (mp.BANK_ACCOUNT) {
    const rawBank = String(mp.BANK_ACCOUNT).replace(/\s+/g, "");
    channels.push(`
      <article class="payment-card ${chosenMethod === "BANK_TRANSFER" ? "is-selected" : ""}">
        <div>
          <small>BANK TRANSFER · ${esc((mp.BANK_NAME || "BANK").toUpperCase())}</small>
          <strong>${esc(mp.BANK_ACCOUNT)}</strong>
          ${mp.BANK_HOLDER ? `<p>a.n. ${esc(mp.BANK_HOLDER)}</p>` : ""}
        </div>
        <button type="button" class="copy-chip" data-copy-value="${esc(rawBank)}" data-copy-label="Bank account number">COPY NO. REKENING</button>
      </article>
    `);
  }

  if (mp.GOPAY_NUMBER) {
    const rawGopay = String(mp.GOPAY_NUMBER).replace(/\s+/g, "");
    channels.push(`
      <article class="payment-card ${chosenMethod === "GOPAY" ? "is-selected" : ""}">
        <div>
          <small>${esc((mp.GOPAY_LABEL || "GOPAY").toUpperCase())}</small>
          <strong>${esc(mp.GOPAY_NUMBER)}</strong>
          ${mp.GOPAY_HOLDER ? `<p>a.n. ${esc(mp.GOPAY_HOLDER)}</p>` : ""}
        </div>
        <button type="button" class="copy-chip" data-copy-value="${esc(rawGopay)}" data-copy-label="GoPay number">COPY GOPAY</button>
      </article>
    `);
  }

  const channelsRoot = document.getElementById("paymentChannels");
  if (channels.length) {
    channelsRoot.innerHTML = channels.join("");
  } else {
    channelsRoot.innerHTML = `
      <article class="payment-card">
        <div>
          <small>MANUAL TRANSFER / QRIS</small>
          <strong>REQUEST PAYMENT DETAILS</strong>
          <p>Order saved (${esc(orderCode)}). Tap Confirm Payment via WhatsApp below to receive our latest QRIS / Bank Account details.</p>
        </div>
      </article>
    `;
  }

  channelsRoot.querySelectorAll("[data-copy-value]").forEach(btn => {
    btn.addEventListener("click", () => {
      copyTextValue(btn.dataset.copyValue, btn.dataset.copyLabel || "Payment detail");
    });
  });

  const itemLines = orderedItems.map(item =>
    `- ${item.name} (${item.size}/${item.color}) x${item.quantity}`
  ).join("\n");

  const methodText = {
    QRIS: "QRIS",
    BANK_TRANSFER: `Transfer Bank (${mp.BANK_NAME || "Bank"})`,
    GOPAY: mp.GOPAY_LABEL || "GoPay"
  }[chosenMethod] || "Transfer Manual";

  const waMessage = [
    `Halo Tn.Imgne, saya ingin konfirmasi pembayaran pesanan:`,
    `Order Code: ${orderCode}`,
    `Nama: ${customer.customer_name}`,
    `Tujuan: ${customer.city}, ${customer.province} ${customer.postal_code}`,
    `Pengiriman: ${result.shipping_method || "-"} (${rupiah(result.shipping_cost || 0)})`,
    `Metode Bayar: ${methodText}`,
    `Total: ${rupiah(totalAmount)}`,
    `Item:\n${itemLines}`,
    `Berikut saya lampirkan bukti pembayarannya.`
  ].join("\n");

  const waBtn = document.getElementById("confirmWaButton");
  if (cfg?.WHATSAPP_NUMBER) {
    waBtn.href = `https://wa.me/${cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;
  }

  document.getElementById("paymentDoneButton").onclick = closeAll;
}

["province", "courier", "service"].forEach(id => {
  document.getElementById(id)?.addEventListener("change", updateCheckoutTotals);
});
["city", "postal_code"].forEach(id => {
  document.getElementById(id)?.addEventListener("input", updateCheckoutTotals);
});

document.getElementById("checkoutForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  if (!cart.length) return toast("Your bag is empty");
  if (!hasSupabase) return toast("Connect Supabase first.");

  const form = Object.fromEntries(new FormData(e.target));
  const btn = document.getElementById("payButton");
  const orderedItems = getCheckoutShippingItems();

  btn.disabled = true;
  btn.textContent = "CREATING ORDER...";

  try {
    const response = await fetch("/api/create-payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        customer: {
          ...form,
          service: form.service || document.getElementById("service")?.value || "REGULER"
        },
        items: orderedItems.map(x => ({
          product_id: x.product_id,
          quantity: x.quantity,
          size: x.size,
          color: x.color
        })),
        payment_method: form.payment_method || "BANK_TRANSFER"
      })
    });

    const result = await response.json();

    if (!response.ok) throw new Error(result.error || "Order could not be created");

    cart = [];
    saveCart();
    e.target.reset();
    showManualPayment(result, form, orderedItems);
    toast("Order saved — complete payment below");

  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "PLACE ORDER & PAY ↗";
  }
});

document.getElementById("filters")?.addEventListener("click", e => {
  const b = e.target.closest("[data-filter]");
  if (!b) return;

  activeFilter = b.dataset.filter;

  document.querySelectorAll(".filter").forEach(x => {
    const active = x === b;
    x.classList.toggle("active", active);
    x.setAttribute("aria-pressed", String(active));
  });

  renderProducts(true);
});

document.querySelectorAll("[data-collection]").forEach(a => {
  a.addEventListener("click", () => {
    activeFilter = a.dataset.collection;

    document.querySelectorAll(".filter").forEach(x => {
      const active = x.dataset.filter === activeFilter;
      x.classList.toggle("active", active);
      x.setAttribute("aria-pressed", String(active));
    });

    renderProducts(true);
  });
});

document.querySelectorAll('a[href="#shop"]').forEach(a => {
  a.addEventListener("click", () => hydrateProductImages(true));
});

document.getElementById("hamb")?.addEventListener("click", () => {
  const nav = document.getElementById("nav");
  const open = nav?.classList.toggle("open");
  document.getElementById("hamb")?.setAttribute("aria-expanded", String(!!open));
});

if (cfg?.WHATSAPP_NUMBER) {
  document.getElementById("chatFloat").href =
    `https://wa.me/${cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent("Halo Tn.Imgne, saya ingin bertanya tentang produk.")}`;
}

if (cfg?.INSTAGRAM_URL) {
  document.getElementById("igLink").href = cfg.INSTAGRAM_URL;
  document.getElementById("footerIg").href = cfg.INSTAGRAM_URL;
}

if (cfg?.CONTACT_EMAIL) {
  const fe = document.getElementById("footerEmail");
  if (fe) {
    fe.href = `mailto:${cfg.CONTACT_EMAIL}`;
    fe.textContent = `${cfg.CONTACT_EMAIL.toUpperCase()} ↗`;
  }
}

loadProducts();
renderCart();
