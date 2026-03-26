import { clerkClient } from "@clerk/express";

export const isAdminUser = async (userId) => {
  const user = await clerkClient.users.getUser(userId);
  return user.privateMetadata.role === "admin";
};

export const protectAdmin = async (req, res, next) => {
  try {
    const { userId } = req.auth();
    const isAdmin = await isAdminUser(userId);
    if (!isAdmin) {
      return res.json({ success: false, message: "Not Authorized" });
    }

    next();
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
