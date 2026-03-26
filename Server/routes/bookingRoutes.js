import express from "express";
import {
  createBooking,
  getOccupiedSeats,
  payForBooking,
  verifyEsewaPayment,
} from "../controllers/bookingController.js";

const bookingRouter = express.Router();

bookingRouter.post("/create", createBooking);
bookingRouter.get("/seats/:showId", getOccupiedSeats);
bookingRouter.post("/pay", payForBooking);
bookingRouter.get("/esewa/success", verifyEsewaPayment);

export default bookingRouter;
