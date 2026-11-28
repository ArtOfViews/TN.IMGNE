const {createClient}=require("@supabase/supabase-js");
const crypto=require("crypto");
const json=(statusCode,body)=>({statusCode,headers:{"Content-Type":"application/json","Cache-Control":"no-store"},body:JSON.stringify(body)});
exports.handler=async(event)=>{
 if(event.httpMethod!=="POST")return json(405,{error:"Method not allowed"});
 let orderId=null;
 try{
  const {SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,MIDTRANS_SERVER_KEY}=process.env;
  if(!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY||!MIDTRANS_SERVER_KEY)throw new Error("Server payment configuration is incomplete");
  const supabase=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY);
  const body=JSON.parse(event.body||"{}"),{customer,items}=body;
  if(!customer?.customer_name||!customer?.email||!customer?.phone||!customer?.address||!customer?.city||!customer?.postal_code||!Array.isArray(items)||!items.length||items.length>20)throw new Error("Please complete all required checkout fields");
  const shippingRates={REGULAR:20000,EXPRESS:35000,PICKUP:0};
  const shipping=shippingRates[customer.shipping];if(shipping===undefined)throw new Error("Invalid shipping method");
  const ids=[...new Set(items.map(x=>String(x.product_id)))];
  const {data:products,error}=await supabase.from("products").select("id,name,price,stock,sizes,colors").in("id",ids).eq("is_active",true);
  if(error)throw error;
  let orderItems=[],subtotal=0;
  for(const line of items){
   const p=products.find(x=>String(x.id)===String(line.product_id));if(!p)throw new Error("A product is no longer available");
   const qty=Math.floor(Number(line.quantity));if(!Number.isInteger(qty)||qty<1||qty>20)throw new Error("Invalid product quantity");
   if(qty>p.stock)throw new Error(`Stock insufficient for ${p.name}`);
   const size=String(line.size||"");const color=String(line.color||"");
   if((p.sizes||[]).length&&!p.sizes.includes(size))throw new Error(`Invalid size for ${p.name}`);
   if((p.colors||[]).length&&!p.colors.includes(color))throw new Error(`Invalid color for ${p.name}`);
   const amount=Number(p.price)*qty;subtotal+=amount;
   orderItems.push({product_id:p.id,name:p.name,quantity:qty,price:Number(p.price),size,color});
  }
  const total=subtotal+shipping,orderCode="TN"+Date.now().toString()+crypto.randomBytes(2).toString("hex").toUpperCase();
  const {data:order,error:orderErr}=await supabase.from("orders").insert({order_code:orderCode,customer_name:String(customer.customer_name).slice(0,120),email:String(customer.email).slice(0,180),phone:String(customer.phone).slice(0,40),address:String(customer.address).slice(0,500),city:String(customer.city).slice(0,100),postal_code:String(customer.postal_code).slice(0,20),shipping_method:customer.shipping,shipping_cost:shipping,notes:String(customer.notes||"").slice(0,500),items:orderItems,subtotal,total,payment_status:"pending",fulfillment_status:"new"}).select().single();
  if(orderErr)throw orderErr;orderId=order.id;
  const auth=Buffer.from(MIDTRANS_SERVER_KEY+":").toString("base64");
  const payload={transaction_details:{order_id:orderCode,gross_amount:total},customer_details:{first_name:String(customer.customer_name).slice(0,50),email:String(customer.email),phone:String(customer.phone)},item_details:[...orderItems.map(x=>({id:String(x.product_id).slice(0,50),price:x.price,quantity:x.quantity,name:x.name.slice(0,50)})),...(shipping?[{id:"SHIPPING",price:shipping,quantity:1,name:"Shipping"}]:[])]};
  const live=process.env.MIDTRANS_IS_PRODUCTION==="true";
  const url=live?"https://app.midtrans.com/snap/v1/transactions":"https://app.sandbox.midtrans.com/snap/v1/transactions";
  const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Basic "+auth},body:JSON.stringify(payload)});
  const result=await response.json();if(!response.ok)throw new Error(result.error_messages?.join(", ")||"Midtrans could not create payment");
  const {error:updateErr}=await supabase.from("orders").update({midtrans_token:result.token,midtrans_redirect_url:result.redirect_url}).eq("id",order.id);if(updateErr)throw updateErr;
  return json(200,{order_code:orderCode,redirect_url:result.redirect_url});
 }catch(e){
  if(orderId&&process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY){try{const s=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);await s.from("orders").delete().eq("id",orderId).eq("payment_status","pending")}catch(_){}}
  return json(400,{error:e.message||"Unable to create payment"});
 }
};
