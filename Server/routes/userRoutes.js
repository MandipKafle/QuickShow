import express from "express";
import {
  getFavorites,
  getUserBookings,
  updateFavourite,
} from "../controllers/userController";

const userRouter = express.Router();

userRouter.get("/bookings", getUserBookings);
userRouter.post("/update-favorite", updateFavourite);
userRouter.post("/favorites", getFavorites);

export default userRouter;
