import express from "express";
import { getMe, loginUser, registerUser } from "../controllers/authController.js";
import { requireUser } from "../middleware/auth.js";

const authRouter = express.Router();

authRouter.post("/register", registerUser);
authRouter.post("/login", loginUser);
authRouter.get("/me", requireUser, getMe);

export default authRouter;
