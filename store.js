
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
let currentLang = (() => {
  try {
    const saved = localStorage.getItem("tn_lang");
    return saved === "id" ? "id" : "en";
  } catch {
    return "en";
  }
})();

const I18N = {
  en: {
    nav_shop: "SHOP",
    nav_manifesto: "MANIFESTO",
    bag_label: "BAG",
    hero_eyebrow: "INDEPENDENT GOODS / INDONESIA",
    hero_title: "MADE FOR<br><em>THE RESTLESS.</em>",
    hero_desc: "Independent graphic goods for people who move to their own frequency. Small runs, strong ideas, no ordinary uniform.",
    hero_cta: "EXPLORE THE GOODS",
    hero_index_left: "01 — INDEPENDENT BY NATURE",
    hero_index_right: "SCROLL TO DISCOVER ↓",
    ticker_text: "INDEPENDENT BY NATURE · DESIGNED TO DISRUPT · MADE TO BE COLLECTED · TN.IMGNE ·",
    shop_eyebrow: "01 — CURRENT INVENTORY",
    shop_title: "FRESH FROM<br><em>THE WORKSHOP.</em>",
    shop_note: "Small runs. Strong ideas.<br>Find your next uniform.",
    filter_all: "ALL GOODS",
    latest_drop: "LATEST DROP ↓",
    loading_inventory: "Loading inventory...",
    empty_inventory: "No products in this category yet.",
    view_product: "VIEW PRODUCT ↗",
    add_to_bag: "ADD TO BAG +",
    out_of_stock: "OUT OF STOCK",
    share_product: "SHARE ↗",
    added_toast: "Added to your bag",
    out_stock_toast: "Product is out of stock",
    empty_bag_toast: "Your bag is empty",
    copied_toast: "copied",
    link_copied_toast: "Product link copied",
    order_saved_toast: "Order saved — complete payment below",
    creating_order: "CREATING ORDER...",
    manifesto_eyebrow: "02 — A SHORT MANIFESTO",
    manifesto_title: "WE MAKE THINGS<br>THAT <em>MEAN SOMETHING.</em>",
    manifesto_desc: "Tn.Imgne is an independent outlet for graphic expression — where street culture, music, art and everyday objects collide. Made for people who choose their own frequency.",
    closing_eyebrow: "03 — STAY IN THE LOOP",
    closing_title: "DON'T MISS<br>THE NEXT <em>DROP.</em>",
    closing_cta: "FOLLOW THE TRANSMISSION",
    footer_copy: "© 2026 TN.IMGNE — INDEPENDENT GOODS DIVISION",
    your_bag: "YOUR BAG",
    empty_bag_text: "Your bag is empty.",
    subtotal_label: "SUBTOTAL",
    proceed_checkout: "PROCEED TO CHECKOUT ↗",
    shipping_calc_note: "Shipping calculated at checkout.",
    checkout_eyebrow: "SECURE CHECKOUT",
    checkout_title: "COMPLETE YOUR ORDER",
    pay_eyebrow: "ORDER CREATED · MANUAL PAYMENT",
    pay_title: "COMPLETE YOUR PAYMENT",
    contact_delivery: "CONTACT & DELIVERY",
    shipped_from: "Shipped from: Kec. Kota Timur, Kota Gorontalo, Gorontalo",
    field_name: "Full name",
    field_phone: "WhatsApp / Phone",
    field_province: "Province",
    select_province: "Select province...",
    field_city: "City / Regency",
    field_postal: "Postal code",
    field_address: "Full shipping address",
    field_expedition: "Expedition",
    field_service: "Shipping service",
    field_payment: "Payment method",
    field_notes: "Order notes",
    order_summary: "ORDER SUMMARY",
    subtotal_word: "Subtotal",
    weight_word: "Est. weight",
    shipping_word: "Shipping",
    total_word: "Total",
    select_province_short: "Select province",
    select_province_quote: "Select your destination province to calculate national J&T / JNE rate.",
    manual_payment_note: "Manual payment: after placing your order, copy our BCA account number or scan / save QRIS (if available), then confirm via WhatsApp.",
    place_order_btn: "PLACE ORDER & PAY ↗",
    order_code_label: "ORDER CODE",
    copy_btn: "COPY",
    total_payment_label: "TOTAL PAYMENT",
    payment_instruction_note: "Transfer the exact total using one of the payment methods below, then confirm via WhatsApp.",
    confirm_wa_btn: "CONFIRM PAYMENT VIA WHATSAPP ↗",
    back_store_btn: "BACK TO STORE",
    chat_us: "CHAT WITH US ↗",
    copy_account_btn: "COPY NO. REKENING",
    save_qris_btn: "SAVE / DOWNLOAD QRIS ↓",
    install_app: "INSTALL APP ↓"
  },
  id: {
    nav_shop: "KATALOG",
    nav_manifesto: "MANIFESTO",
    bag_label: "TAS",
    hero_eyebrow: "PRODUK INDEPENDEN / INDONESIA",
    hero_title: "DIBUAT UNTUK<br><em>YANG TAK MAU DIAM.</em>",
    hero_desc: "Karya grafis independen bagi mereka yang bergerak di frekuensinya sendiri. Produksi terbatas, ide kuat, bukan seragam biasa.",
    hero_cta: "JELAJAHI PRODUK",
    hero_index_left: "01 — INDEPENDEN SECARA ALAMI",
    hero_index_right: "GULIR KE BAWAH ↓",
    ticker_text: "INDEPENDEN SECARA ALAMI · DIRANCANG MENGGUGAT · LAYAK DIKOLEKSI · TN.IMGNE ·",
    shop_eyebrow: "01 — KATALOG TERBARU",
    shop_title: "BARU DARI<br><em>WORKSHOP KAMI.</em>",
    shop_note: "Produksi terbatas. Ide kuat.<br>Temukan seragam barumu.",
    filter_all: "SEMUA PRODUK",
    latest_drop: "RILIS TERBARU ↓",
    loading_inventory: "Memuat katalog...",
    empty_inventory: "Belum ada produk di kategori ini.",
    view_product: "LIHAT PRODUK ↗",
    add_to_bag: "TAMBAH KE TAS +",
    out_of_stock: "STOK HABIS",
    share_product: "BAGIKAN ↗",
    added_toast: "Ditambahkan ke tas",
    out_stock_toast: "Stok produk habis",
    empty_bag_toast: "Tas belanja masih kosong",
    copied_toast: "berhasil disalin",
    link_copied_toast: "Link produk disalin",
    order_saved_toast: "Pesanan tersimpan — lanjutkan pembayaran di bawah",
    creating_order: "MEMBUAT PESANAN...",
    manifesto_eyebrow: "02 — MANIFESTO SINGKAT",
    manifesto_title: "KAMI MEMBUAT KARYA<br>YANG <em>BERMAKNA.</em>",
    manifesto_desc: "Tn.Imgne adalah ruang ekspresi grafis independen — tempat budaya jalanan, musik, seni, dan benda sehari-hari bertemu. Dibuat untuk mereka yang memilih frekuensinya sendiri.",
    closing_eyebrow: "03 — TETAP TERHUBUNG",
    closing_title: "JANGAN LEWATKAN<br>RILIS <em>BERIKUTNYA.</em>",
    closing_cta: "IKUTI TRANSMISI",
    footer_copy: "© 2026 TN.IMGNE — DIVISI PRODUK INDEPENDEN",
    your_bag: "TAS BELANJA",
    empty_bag_text: "Tas belanja masih kosong.",
    subtotal_label: "SUBTOTAL",
    proceed_checkout: "LANJUT CHECKOUT ↗",
    shipping_calc_note: "Ongkos kirim dihitung saat checkout.",
    checkout_eyebrow: "CHECKOUT AMAN",
    checkout_title: "LENGKAPI PESANAN",
    pay_eyebrow: "PESANAN TERSIMPAN · BAYAR MANUAL",
    pay_title: "SELESAIKAN PEMBAYARAN",
    contact_delivery: "KONTAK & PENGIRIMAN",
    shipped_from: "Dikirim dari: Kec. Kota Timur, Kota Gorontalo, Gorontalo",
    field_name: "Nama lengkap",
    field_phone: "WhatsApp / No. HP",
    field_province: "Provinsi",
    select_province: "Pilih provinsi...",
    field_city: "Kota / Kabupaten",
    field_postal: "Kode pos",
    field_address: "Alamat lengkap pengiriman",
    field_expedition: "Ekspedisi",
    field_service: "Layanan kirim",
    field_payment: "Metode pembayaran",
    field_notes: "Catatan pesanan",
    order_summary: "RINGKASAN PESANAN",
    subtotal_word: "Subtotal",
    weight_word: "Estimasi berat",
    shipping_word: "Ongkir",
    total_word: "Total",
    select_province_short: "Pilih provinsi",
    select_province_quote: "Pilih provinsi tujuan untuk menghitung ongkir nasional J&T / JNE.",
    manual_payment_note: "Pembayaran manual: setelah pesan, salin nomor rekening BCA kami atau scan/simpan QRIS (jika tersedia), lalu konfirmasi via WhatsApp.",
    place_order_btn: "BUAT PESANAN & BAYAR ↗",
    order_code_label: "KODE ORDER",
    copy_btn: "SALIN",
    total_payment_label: "TOTAL BAYAR",
    payment_instruction_note: "Transfer sesuai total di atas melalui metode berikut, lalu konfirmasi lewat WhatsApp.",
    confirm_wa_btn: "KONFIRMASI PEMBAYARAN VIA WHATSAPP ↗",
    back_store_btn: "KEMBALI KE TOKO",
    chat_us: "CHAT KAMI ↗",
    copy_account_btn: "SALIN NO. REKENING",
    save_qris_btn: "SIMPAN / UNDUH QRIS ↓",
    install_app: "PASANG APLIKASI ↓"
  }
};

const tr = key => I18N[currentLang]?.[key] || I18N.en[key] || key;

function applyLanguage(lang) {
  currentLang = lang === "id" ? "id" : "en";
  try {
    localStorage.setItem("tn_lang", currentLang);
  } catch {}
  document.documentElement.lang = currentLang;

  document.querySelectorAll(".lang-btn").forEach(btn => {
    const active = btn.dataset.lang === currentLang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const val = tr(el.dataset.i18n);
    if (val) el.textContent = val;
  });

  document.querySelectorAll("[data-i18n-html]").forEach(el => {
    const val = tr(el.dataset.i18nHtml);
    if (val) el.innerHTML = val;
  });

  const modal = document.getElementById("checkoutModal");
  const isPaymentOpen = modal?.classList.contains("show") && !document.getElementById("paymentStep")?.hidden;
  const titleEl = document.getElementById("checkoutTitle");
  const eyebrowEl = document.getElementById("checkoutEyebrow");
  if (titleEl) titleEl.textContent = isPaymentOpen ? tr("pay_title") : tr("checkout_title");
  if (eyebrowEl) eyebrowEl.innerHTML = `<span></span> <span class="eyebrow-text">${esc(isPaymentOpen ? tr("pay_eyebrow") : tr("checkout_eyebrow"))}</span>`;

  renderProducts();
  renderCart();
  if (modal?.classList.contains("show") && !isPaymentOpen) {
    updateCheckoutTotals();
  }
}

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
            <span class="product-view-hint">${esc(tr("view_product"))}</span>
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
          ${p.stock > 0 ? tr("add_to_bag") : tr("out_of_stock")}
        </button>
      </article>
    `;
  }).join("") || `<p class='loading'>${esc(tr("empty_inventory"))}</p>`;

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
    p.stock > 0 ? tr("add_to_bag") : tr("out_of_stock");
  document.getElementById("shareProduct").textContent = tr("share_product");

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
      toast(tr("link_copied_toast"));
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
  if (!p || p.stock < 1) return toast(tr("out_stock_toast"));

  const line = cart.find(x => String(x.id) === String(id));

  if (line) line.qty = Math.min(line.qty + 1, p.stock);
  else cart.push({
    id: p.id,
    qty: 1,
    size: (p.sizes || ["One Size"])[0],
    color: (p.colors || ["Default"])[0]
  });

  saveCart();
  toast(tr("added_toast"));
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
    }).join("") || `<p class='loading'>${esc(tr("empty_bag_text"))}</p>`;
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
  if (!cart.length) return toast(tr("empty_bag_toast"));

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
      toast(`${label} ${tr("copied_toast")}`);
    } else {
      throw new Error("clipboard fallback");
    }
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
      toast(`${label} ${tr("copied_toast")}`);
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
    if (labelEl) labelEl.textContent = tr("select_province_short");
    document.getElementById("shippingCost").textContent = tr("select_province_short");
    document.getElementById("checkoutTotal").textContent = rupiah(sub);
    if (quoteEl) quoteEl.textContent = tr("select_province_quote");
  }
}

function renderCheckout() {
  const formEl = document.getElementById("checkoutForm");
  const stepEl = document.getElementById("paymentStep");
  const titleEl = document.getElementById("checkoutTitle");
  const eyebrowEl = document.getElementById("checkoutEyebrow");
  if (formEl) formEl.hidden = false;
  if (stepEl) stepEl.hidden = true;
  if (titleEl) titleEl.textContent = tr("checkout_title");
  if (eyebrowEl) eyebrowEl.innerHTML = `<span></span> <span class="eyebrow-text">${esc(tr("checkout_eyebrow"))}</span>`;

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
  if (titleEl) titleEl.textContent = tr("pay_title");
  if (eyebrowEl) eyebrowEl.innerHTML = `<span></span> <span class="eyebrow-text">${esc(tr("pay_eyebrow"))}</span>`;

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
        <a class="acid-button full-button" href="${esc(mp.QRIS_IMAGE)}" download="TN-IMGNE-QRIS.png">${esc(tr("save_qris_btn"))}</a>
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
        <button type="button" class="copy-chip" data-copy-value="${esc(rawBank)}" data-copy-label="No. Rekening">${esc(tr("copy_account_btn"))}</button>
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

  if (!cart.length) return toast(tr("empty_bag_toast"));
  if (!hasSupabase) return toast("Connect Supabase first.");

  const form = Object.fromEntries(new FormData(e.target));
  const btn = document.getElementById("payButton");
  const orderedItems = getCheckoutShippingItems();

  btn.disabled = true;
  btn.textContent = tr("creating_order");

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
    toast(tr("order_saved_toast"));

  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = tr("place_order_btn");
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

document.querySelectorAll(".lang-btn").forEach(btn => {
  btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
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

function setupStorePwa() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  const isMacNative = navigator.userAgent.includes("TnImgneStoreMac");
  const isStandalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator?.standalone === true;
  const btn = document.getElementById("installStoreBtn");
  let deferredPrompt = null;

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    if (btn && !isMacNative && !isStandalone) {
      btn.hidden = false;
    }
  });

  btn?.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    btn.hidden = true;
  });
}

setupStorePwa();
applyLanguage(currentLang);
loadProducts();
