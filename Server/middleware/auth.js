import { clerkClient } from "@clerk/express";
import { verifyAdminSessionToken } from "../utils/adminSession.js";

const normalizeValue = (value) => value?.trim?.().toLowerCase?.() || "";

const getUserPrimaryEmail = (user) =>
  user?.emailAddresses?.find((email) => email.id === user.primaryEmailAddressId)
    ?.emailAddress ||
  user?.emailAddresses?.[0]?.emailAddress ||
  "";

const getAllowedAdminIdentifiers = () =>
  [
    process.env.ADMIN_LOGIN,
    process.env.ADMIN_EMAIL,
    process.env.ADMIN_USERNAME,
  ]
    .filter(Boolean)
    .map(normalizeValue);

export const getAdminSession = (req) =>
  verifyAdminSessionToken(req.header("x-admin-session"));

export const isAdminUser = async (userId) => {
  if (!userId) return false;

  const user = await clerkClient.users.getUser(userId);
  const primaryEmail = normalizeValue(getUserPrimaryEmail(user));
  const username = normalizeValue(user.username);
  const allowedIdentifiers = getAllowedAdminIdentifiers();

  return (
    user.privateMetadata.role === "admin" ||
    allowedIdentifiers.includes(primaryEmail) ||
    allowedIdentifiers.includes(username)
  );
};

export const protectAdmin = async (req, res, next) => {
  try {
    const adminSession = getAdminSession(req);
    if (adminSession) {
      req.adminAuth = {
        source: "env",
        identifier: adminSession.identifier,
      };
      return next();
    }

    const { userId } = req.auth();
    const isAdmin = await isAdminUser(userId);
    if (!isAdmin) {
      return res.json({ success: false, message: "Not Authorized" });
    }

    req.adminAuth = {
      source: "clerk",
      userId,
    };

    return next();
  } catch (error) {
    return res.json({ success: false, message: "Not Authorized" });
  }
};

// import { clerkClient } from "@clerk/express";

// export const protectAdmin = async (req, res, next) => {
//   try {
//     if (!req.auth || !req.auth().userId) {
//       return res
//         .status(401)
//         .json({ success: false, message: "Unauthenticated" });
//     }

//     const { userId } = req.auth();
//     const user = await clerkClient.users.getUser(userId);

//     if (user.privateMetadata.role !== "admin") {
//       return res
//         .status(403)
//         .json({ success: false, message: "Not Authorized" });
//     }

//     next();
//   } catch (error) {
//     return res.status(401).json({ success: false, message: "Not Authorized" });
//   }
// };
