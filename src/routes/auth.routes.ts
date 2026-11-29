import { Router } from "express";
import { login, logout, refresh, register } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/authentication.js";

const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", authenticate, logout);

export default authRouter;
