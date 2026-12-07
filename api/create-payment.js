const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");
const { calculateShipping } = require("../shipping-rates.js");

const PAYMENT_TYPES = {
  QRIS: "manual_qris",
  BANK_TRANSFER: "manual_bank",
  GOPAY: "manual_gopay",
  MANUAL: "manual",
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Server database configuration is incomplete");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { customer, items, payment_method } = body;

    if (
      !customer?.customer_name ||
      !customer?.email ||
      !customer?.phone ||
      !customer?.address ||
      !customer?.province ||
      !customer?.city ||
      !customer?.postal_code ||
      !Array.isArray(items) ||
      !items.length ||
      items.length > 20
    ) {
      throw new Error("Please complete all required checkout fields");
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

    const shippingQuote = calculateShipping({
      courier: customer.courier || "JNT",
      service: customer.service || "REGULER",
      province: customer.province,
      city: customer.city,
      postal_code: customer.postal_code,
      items: orderItems,
    });

    const shipping = shippingQuote.cost;
    const total = subtotal + shipping;
    const orderCode =
      "TN" +
      Date.now().toString() +
      crypto.randomBytes(2).toString("hex").toUpperCase();

    const paymentType = PAYMENT_TYPES[payment_method] || "manual";
    const fullCity = `${String(customer.city).trim()}, ${String(customer.province).trim()}`.slice(0, 100);

    const { error: orderErr } = await supabase
      .from("orders")
      .insert({
        order_code: orderCode,
        customer_name: String(customer.customer_name).slice(0, 120),
        email: String(customer.email).slice(0, 180),
        phone: String(customer.phone).slice(0, 40),
        address: String(customer.address).slice(0, 500),
        city: fullCity,
        postal_code: String(customer.postal_code).slice(0, 20),
        shipping_method: shippingQuote.methodCode.slice(0, 80),
        shipping_cost: shipping,
        notes: String(customer.notes || "").slice(0, 500),
        items: orderItems,
        subtotal,
        total,
        payment_status: "pending",
        payment_type: paymentType,
        fulfillment_status: "new",
      });

    if (orderErr) throw orderErr;

    return res.status(200).json({
      order_code: orderCode,
      subtotal,
      shipping_cost: shipping,
      shipping_method: shippingQuote.methodCode,
      weight_kg: shippingQuote.weightKg,
      total,
      payment_type: paymentType,
      mode: "manual",
    });
  } catch (error) {
    console.error("create-payment error:", error);

    return res.status(400).json({
      error: error.message || "Unable to create order",
    });
  }
};
