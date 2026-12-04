const crypto = require("crypto");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { token, password } = body;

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
      !crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expectedToken))
    ) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (typeof password !== "string" || password.length < 12) {
      return res.status(400).json({
        error: "Password must be at least 12 characters",
      });
    }

    const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });

    if (!response.ok) {
      throw new Error("Unable to retrieve admin user");
    }

    const data = await response.json();
    const admin = (data.users || []).find(
      (user) => user.email?.toLowerCase() === adminEmail.toLowerCase()
    );

    if (!admin) {
      throw new Error("Admin user not found");
    }

    const update = await fetch(
      `${supabaseUrl}/auth/v1/admin/users/${admin.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({ password }),
      }
    );

    if (!update.ok) {
      throw new Error("Password update failed");
    }

    return res.status(200).json({ message: "Admin password updated" });
  } catch (error) {
    console.error("reset-admin-password error:", error);
    return res.status(500).json({ error: "Password reset failed" });
  }
};
