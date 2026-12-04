const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).send("Method not allowed");
  }

  try {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, MIDTRANS_SERVER_KEY } =
      process.env;

    if (!MIDTRANS_SERVER_KEY) {
      throw new Error("Midtrans key missing");
    }
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase server configuration missing");
    }

    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    const expected = crypto
      .createHash("sha512")
      .update(
        String(body.order_id) +
          String(body.status_code) +
          String(body.gross_amount) +
          MIDTRANS_SERVER_KEY
      )
      .digest("hex");

    const received = String(body.signature_key || "");
    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received))
    ) {
      return res.status(403).send("Invalid signature");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const transactionStatus = body.transaction_status;
    const fraud = body.fraud_status;

    let paymentStatus = transactionStatus;
    if (transactionStatus === "capture" && fraud === "challenge") {
      paymentStatus = "challenge";
    } else if (transactionStatus === "capture" && fraud === "accept") {
      paymentStatus = "capture";
    }

    const { data, error } = await supabase.rpc("confirm_store_order_payment", {
      p_order_code: body.order_id,
      p_payment_status: paymentStatus,
      p_payment_type: body.payment_type || null,
      p_transaction_id: body.transaction_id || null,
      p_gross_amount: Number(body.gross_amount),
    });

    if (error) throw error;
    if (data !== true) {
      return res.status(404).send("Order not found");
    }

    return res.status(200).send("OK");
  } catch (error) {
    console.error("midtrans-webhook error:", error);
    return res.status(400).send(error.message || "Webhook error");
  }
};
