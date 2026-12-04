const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");

const SHIPPING_RATES = {
  REGULAR: 20000,
  EXPRESS: 35000,
  PICKUP: 0,
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let orderId = null;

  try {
    const {
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      MIDTRANS_SERVER_KEY,
      MIDTRANS_IS_PRODUCTION,
    } = process.env;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !MIDTRANS_SERVER_KEY) {
      throw new Error("Server payment configuration is incomplete");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { customer, items } = body;

    if (
      !customer?.customer_name ||
      !customer?.email ||
      !customer?.phone ||
      !customer?.address ||
      !customer?.city ||
      !customer?.postal_code ||
      !Array.isArray(items) ||
      !items.length ||
      items.length > 20
    ) {
      throw new Error("Please complete all required checkout fields");
    }

    const shipping = SHIPPING_RATES[customer.shipping];
    if (shipping === undefined) {
      throw new Error("Invalid shipping method");
    }

    const ids = [...new Set(items.map((x) => String(x.product_id)))];
    const { data: products, error } = await supabase
      .from("products")
      .select("id,name,price,stock,sizes,colors")
      .in("id", ids)
      .eq("is_active", true);

    if (error) throw error;

    const orderItems = [];
    let subtotal = 0;

    for (const line of items) {
      const product = products.find(
        (x) => String(x.id) === String(line.product_id)
      );
      if (!product) {
        throw new Error("A product is no longer available");
      }

      const qty = Math.floor(Number(line.quantity));
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
        throw new Error("Invalid product quantity");
      }
      if (qty > product.stock) {
        throw new Error(`Stock insufficient for ${product.name}`);
      }

      const size = String(line.size || "");
      const color = String(line.color || "");
      if ((product.sizes || []).length && !product.sizes.includes(size)) {
        throw new Error(`Invalid size for ${product.name}`);
      }
      if ((product.colors || []).length && !product.colors.includes(color)) {
        throw new Error(`Invalid color for ${product.name}`);
      }

      const unitPrice = Number(product.price);
      subtotal += unitPrice * qty;
      orderItems.push({
        product_id: product.id,
        name: product.name,
        quantity: qty,
        price: unitPrice,
        size,
        color,
      });
    }

    const total = subtotal + shipping;
    const orderCode =
      "TN" +
      Date.now().toString() +
      crypto.randomBytes(2).toString("hex").toUpperCase();

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        order_code: orderCode,
        customer_name: String(customer.customer_name).slice(0, 120),
        email: String(customer.email).slice(0, 180),
        phone: String(customer.phone).slice(0, 40),
        address: String(customer.address).slice(0, 500),
        city: String(customer.city).slice(0, 100),
        postal_code: String(customer.postal_code).slice(0, 20),
        shipping_method: customer.shipping,
        shipping_cost: shipping,
        notes: String(customer.notes || "").slice(0, 500),
        items: orderItems,
        subtotal,
        total,
        payment_status: "pending",
        fulfillment_status: "new",
      })
      .select()
      .single();

    if (orderErr) throw orderErr;
    orderId = order.id;

    const auth = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64");
    const payload = {
      transaction_details: {
        order_id: orderCode,
        gross_amount: total,
      },
      customer_details: {
        first_name: String(customer.customer_name).slice(0, 50),
        email: String(customer.email),
        phone: String(customer.phone),
      },
      item_details: [
        ...orderItems.map((x) => ({
          id: String(x.product_id).slice(0, 50),
          price: x.price,
          quantity: x.quantity,
          name: x.name.slice(0, 50),
        })),
        ...(shipping
          ? [{ id: "SHIPPING", price: shipping, quantity: 1, name: "Shipping" }]
          : []),
      ],
    };

    const live = MIDTRANS_IS_PRODUCTION === "true";
    const url = live
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(
        result.error_messages?.join(", ") || "Midtrans could not create payment"
      );
    }

    const { error: updateErr } = await supabase
      .from("orders")
      .update({
        midtrans_token: result.token,
        midtrans_redirect_url: result.redirect_url,
      })
      .eq("id", order.id);

    if (updateErr) throw updateErr;

    return res.status(200).json({
      order_code: orderCode,
      redirect_url: result.redirect_url,
    });
  } catch (error) {
    console.error("create-payment error:", error);

    if (
      orderId &&
      process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      try {
        const supabase = createClient(
          process.env.SUPABASE_URL,
          process.env.SUPABASE_SERVICE_ROLE_KEY
        );
        await supabase
          .from("orders")
          .delete()
          .eq("id", orderId)
          .eq("payment_status", "pending");
      } catch (cleanupErr) {
        console.error("create-payment cleanup error:", cleanupErr);
      }
    }

    return res.status(400).json({
      error: error.message || "Unable to create payment",
    });
  }
};
