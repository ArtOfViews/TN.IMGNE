const {createClient}=require("@supabase/supabase-js");
const crypto=require("crypto");
exports.handler=async(event)=>{
 if(event.httpMethod!=="POST")return{statusCode:405,body:"Method not allowed"};
 try{
  const body=JSON.parse(event.body||"{}"),key=process.env.MIDTRANS_SERVER_KEY;
  if(!key)throw new Error("Midtrans key missing");
  const expected=crypto.createHash("sha512").update(String(body.order_id)+String(body.status_code)+String(body.gross_amount)+key).digest("hex");
  if(expected!==body.signature_key)return{statusCode:403,body:"Invalid signature"};
  const supabase=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
  const transactionStatus=body.transaction_status,fraud=body.fraud_status;
  let paymentStatus=transactionStatus;
  if(transactionStatus==="capture"&&fraud==="challenge")paymentStatus="challenge";
  else if(transactionStatus==="capture"&&fraud==="accept")paymentStatus="capture";
  const {data,error}=await supabase.rpc("confirm_store_order_payment",{p_order_code:body.order_id,p_payment_status:paymentStatus,p_payment_type:body.payment_type||null,p_transaction_id:body.transaction_id||null,p_gross_amount:Number(body.gross_amount)});
  if(error)throw error;if(data!==true)return{statusCode:404,body:"Order not found"};
  return{statusCode:200,body:"OK"};
 }catch(e){return{statusCode:400,body:e.message}}
};
