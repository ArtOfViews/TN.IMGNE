const crypto = require("crypto");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const { token, password } = JSON.parse(event.body || "{}");

    const expectedToken = process.env.ADMIN_RESET_TOKEN;
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const adminEmail = process.env.ADMIN_EMAIL;

    if (!expectedToken || !supabaseUrl || !serviceKey || !adminEmail) {
      throw new Error("Server configuration is incomplete");
    }

    if (
      typeof token !== "string" ||
      token.length !== expectedToken.length ||
      !crypto.timingSafeEqual(
        Buffer.from(token),
        Buffer.from(expectedToken)
      )
    ) {
      return {
        statusCode: 401,
        body: JSON.stringify({ error: "Unauthorized" }),
      };
    }

    if (typeof password !== "string" || password.length < 12) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Password must be at least 12 characters",
        }),
      };
    }

    const response = await fetch(
      ⁠ ${supabaseUrl}/auth/v1/admin/users ⁠,
      {
        headers: {
          apikey: serviceKey,
          Authorization: ⁠ Bearer ${serviceKey} ⁠,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Unable to retrieve admin user");
    }

    const data = await response.json();
    const admin = data.users.find(
      (user) => user.email?.toLowerCase() === adminEmail.toLowerCase()
    );

    if (!admin) {
      throw new Error("Admin user not found");
    }

    const update = await fetch(
      ⁠ ${supabaseUrl}/auth/v1/admin/users/${admin.id} ⁠,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: ⁠ Bearer ${serviceKey} ⁠,
        },
        body: JSON.stringify({ password }),
      }
    );

    if (!update.ok) {
      throw new Error("Password update failed");
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Admin password updated" }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Password reset failed" }),
    };
  }
};
const token = prompt("Masukkan ADMIN_RESET_TOKEN");
const password = prompt("Masukkan password baru (minimal 12 karakter)");

fetch("/.netlify/functions/reset-admin-password", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    token: token,
    password: password
  })
})
.then(async response => {
  const result = await response.json();
  console.log(response.status, result);
});
