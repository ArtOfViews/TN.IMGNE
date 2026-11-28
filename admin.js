const C=window.TN_CONFIG;const client=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);let session=null,products=[],orders=[];
const $=id=>document.getElementById(id),notify=m=>{let t=$("adminToast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2500)};
async function init(){let r=await client.auth.getSession();session=r.data.session;if(session)showDashboard()}
function showDashboard(){$("loginPanel").hidden=true;$("dashboard").hidden=false;loadAll()}
$("loginForm").onsubmit=async e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));let r=await client.auth.signInWithPassword({email:f.email,password:f.password});if(r.error)$("loginMessage").textContent=r.error.message;else{session=r.data.session;showDashboard()}}
$("logout").onclick=async()=>{await client.auth.signOut();location.reload()};
async function loadAll(){await Promise.all([loadProducts(),loadOrders()])}
async function loadProducts(){let r=await client.from("products").select("*").order("created_at",{ascending:false});if(r.error)return notify(r.error.message);products=r.data||[];$("statProducts").textContent=products.length;$("statLow").textContent=products.filter(p=>p.stock<=5).length;renderProducts()}
function renderProducts(){$("productTable").innerHTML=`<table><thead><tr><th>IMAGE</th><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${products.map(p=>`<tr><td>${p.image_url?`<img src="${p.image_url}">`:"—"}</td><td>${p.name}</td><td>${p.category}</td><td>${Number(p.price).toLocaleString("id-ID")}</td><td>${p.stock}</td><td>${p.is_active?"VISIBLE":"HIDDEN"}</td><td><div class="table-actions"><button onclick="editProduct('${p.id}')">EDIT</button><button class="danger" onclick="deleteProduct('${p.id}')">DELETE</button></div></td></tr>`).join("")}</tbody></table>`}
$("newProduct").onclick=()=>openForm();$("cancelProduct").onclick=()=>{$("productForm").hidden=true;$("productForm").reset()};
function openForm(p){let f=$("productForm");f.hidden=false;f.reset();$("imagePreview").innerHTML="";$("formTitle").textContent=p?"EDIT PRODUCT":"ADD PRODUCT";if(p){for(let [k,v] of Object.entries(p)){let el=f.elements[k];if(!el)continue;if(k==="sizes"||k==="colors")el.value=(v||[]).join(", ");else if(k==="is_active")el.checked=v;else if(k!=="image_url")el.value=v??""}f.dataset.oldImage=p.image_url||""}else{f.elements.is_active.checked=true;f.dataset.oldImage=""}f.scrollIntoView({behavior:"smooth"})}
window.editProduct=id=>openForm(products.find(p=>p.id===id));
window.deleteProduct=async id=>{if(!confirm("Delete this product?"))return;let r=await client.from("products").delete().eq("id",id);if(r.error)notify(r.error.message);else{notify("Product deleted");loadProducts()}};
$("imageFiles").onchange=e=>{$("imagePreview").innerHTML=[...e.target.files].map(f=>`<img src="${URL.createObjectURL(f)}">`).join("")};
$("productForm").onsubmit=async e=>{e.preventDefault();let f=e.target,d=new FormData(f),id=d.get("id"),record={name:d.get("name"),category:d.get("category"),price:Number(d.get("price")),stock:Number(d.get("stock")),sizes:d.get("sizes").split(",").map(x=>x.trim()).filter(Boolean),colors:d.get("colors").split(",").map(x=>x.trim()).filter(Boolean),tag:d.get("tag"),code:d.get("code"),description:d.get("description"),is_active:f.elements.is_active.checked,image_url:f.dataset.oldImage||null};let uploads=[...$("imageFiles").files];if(uploads.length){let urls=[];for(let file of uploads){if(file.size>5*1024*1024)return notify("Image must be 5 MB or smaller");let path=`${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"-")}`;let up=await client.storage.from("product-images").upload(path,file,{upsert:false});if(up.error)return notify(up.error.message);urls.push(client.storage.from("product-images").getPublicUrl(path).data.publicUrl)}record.image_url=urls[0]}let r=id?await client.from("products").update(record).eq("id",id):await client.from("products").insert(record);if(r.error)notify(r.error.message);else{notify("Product saved");f.hidden=true;loadProducts()}};
async function loadOrders(){let r=await client.from("orders").select("*").order("created_at",{ascending:false});if(r.error)return notify(r.error.message);orders=r.data||[];$("statOrders").textContent=orders.length;$("statPaid").textContent=orders.filter(o=>o.payment_status==="settlement"||o.payment_status==="capture").length;renderOrders()}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderOrders(){$("ordersTable").innerHTML=`<table><thead><tr><th>ORDER</th><th>CUSTOMER / DELIVERY</th><th>TOTAL</th><th>PAYMENT</th><th>FULFILLMENT</th><th>TRACKING NUMBER</th><th>DATE</th></tr></thead><tbody>${orders.map(o=>`<tr><td><b>${esc(o.order_code)}</b><br><small>${esc((o.items||[]).map(x=>`${x.name} ×${x.quantity}`).join(", "))}</small></td><td>${esc(o.customer_name)}<br>${esc(o.email)}<br><small>${esc(o.phone)} · ${esc(o.city||"")}</small></td><td>Rp${Number(o.total).toLocaleString("id-ID")}</td><td>${esc(o.payment_status||"pending")}<br><small>${esc(o.payment_type||"")}</small></td><td><select onchange="updateFulfillment('${o.id}',this.value)"><option value="new" ${o.fulfillment_status==="new"?"selected":""}>new</option><option value="processing" ${o.fulfillment_status==="processing"?"selected":""}>processing</option><option value="shipped" ${o.fulfillment_status==="shipped"?"selected":""}>shipped</option><option value="completed" ${o.fulfillment_status==="completed"?"selected":""}>completed</option><option value="cancelled" ${o.fulfillment_status==="cancelled"?"selected":""}>cancelled</option></select></td><td><input id="track-${o.id}" value="${esc(o.tracking_number||"")}" placeholder="Resi / tracking" style="min-width:135px"><button onclick="saveTracking('${o.id}')">SAVE</button></td><td>${new Date(o.created_at).toLocaleDateString("id-ID")}</td></tr>`).join("")}</tbody></table>`}
window.updateFulfillment=async(id,v)=>{let r=await client.from("orders").update({fulfillment_status:v}).eq("id",id);if(r.error)notify(r.error.message);else{notify("Order status updated");loadOrders()}};
window.saveTracking=async id=>{let value=$("track-"+id).value.trim();let r=await client.from("orders").update({tracking_number:value,fulfillment_status:value?"shipped":undefined}).eq("id",id);if(r.error)notify(r.error.message);else{notify("Tracking number saved");loadOrders()}};
$("refreshOrders").onclick=loadOrders;
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));$("productsTab").hidden=b.dataset.tab!=="productsTab";$("ordersTab").hidden=b.dataset.tab!=="ordersTab"});
init();
// =====================================
// PASSWORD RESET
// =====================================

// Membuat tombol Forgot Password
const resetButton = document.createElement("button");
resetButton.type = "button";
resetButton.className = "acid-btn full";
resetButton.textContent = "FORGOT PASSWORD?";
$("loginForm").appendChild(resetButton);

// Mengirim email reset password
resetButton.onclick = async () => {
    const email = $("loginForm").elements.email.value.trim();

    if (!email) {
        $("loginMessage").textContent =
            "Masukkan email admin terlebih dahulu.";
        return;
    }

    resetButton.disabled = true;
    $("loginMessage").textContent =
        "Mengirim email reset password...";

    try {
        const { error } =
            await client.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + "/admin.html"
            });

        $("loginMessage").textContent = error
            ? error.message
            : "Link reset password sudah dikirim. Periksa email Baginda.";

    } catch (error) {
        $("loginMessage").textContent = error.message;
    }

    resetButton.disabled = false;
};

// Mendeteksi link pemulihan password
client.auth.onAuthStateChange(async (event) => {
    if (event !== "PASSWORD_RECOVERY") return;

    const password = window.prompt(
        "Masukkan password admin yang baru (minimal 6 karakter):"
    );

    if (!password) {
        $("loginMessage").textContent =
            "Penggantian password dibatalkan.";
        return;
    }

    if (password.length < 6) {
        $("loginMessage").textContent =
            "Password minimal harus 6 karakter.";
        return;
    }

    const { error } = await client.auth.updateUser({
        password: password
    });

    $("loginMessage").textContent = error
        ? error.message
        : "Password berhasil diperbarui. Silakan login kembali.";
});
