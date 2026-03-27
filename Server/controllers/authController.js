import { createAdminSessionToken, verifyAdminSessionToken } from "../utils/adminSession.js";

const getAllowedAdminIdentifiers = () =>
  [
    process.env.ADMIN_LOGIN,
    process.env.ADMIN_EMAIL,
    process.env.ADMIN_USERNAME,
  ]
    .filter(Boolean)
    .map((value) => value.trim().toLowerCase());

export const loginAdmin = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    const normalizedIdentifier = identifier?.trim().toLowerCase();
    const allowedIdentifiers = getAllowedAdminIdentifiers();
    const expectedPassword = process.env.ADMIN_PASSWORD;

    if (!normalizedIdentifier || !password) {
      return res.json({ success: false, message: "Missing admin credentials" });
    }

    if (!expectedPassword || allowedIdentifiers.length === 0) {
      return res.json({
        success: false,
        message: "Admin env credentials are not configured",
      });
    }

    if (
      !allowedIdentifiers.includes(normalizedIdentifier) ||
      password !== expectedPassword
    ) {
      return res.json({ success: false, message: "Invalid admin credentials" });
    }

    const token = createAdminSessionToken({ identifier: normalizedIdentifier });

    return res.json({
      success: true,
      token,
      admin: {
        identifier: normalizedIdentifier,
        source: "env",
      },
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const getAdminSession = async (req, res) => {
  try {
    const token = req.header("x-admin-session");
    const session = verifyAdminSessionToken(token);

    if (!session) {
      return res.json({ success: false, isValid: false });
    }

    return res.json({
      success: true,
      isValid: true,
      admin: {
        identifier: session.identifier,
        source: "env",
      },
    });
  } catch (error) {
    return res.json({ success: false, isValid: false, message: error.message });
  }
};
