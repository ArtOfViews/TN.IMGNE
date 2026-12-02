
async function loadOrders() {
  const result = await client
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (result.error) {
    console.warn("Orders table unavailable:", result.error.message);

    orders = [];

    $("statOrders").textContent = "—";
    $("statPaid").textContent = "—";

    $("ordersTable").innerHTML = `
      <p class="admin-message">
        Orders table is not configured in Supabase yet.
        Product management and image uploads remain available.
      </p>
    `;

    return;
  }

  orders = result.data || [];

  $("statOrders").textContent = orders.length;

  $("statPaid").textContent = orders.filter(order =>
    order.payment_status === "settlement" ||
    order.payment_status === "capture"
  ).length;

  renderOrders();
}
