import express from "express";
import { getAdminSession, loginAdmin } from "../controllers/authController.js";

const authRouter = express.Router();

authRouter.post("/admin/login", loginAdmin);
authRouter.get("/admin/session", getAdminSession);

export default authRouter;
