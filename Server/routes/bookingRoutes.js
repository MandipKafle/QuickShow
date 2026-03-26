import express from "express";
import {
  createBooking,
  getOccupiedSeats,
  payForBooking,
} from "../controllers/bookingController.js";

const bookingRouter = express.Router();

bookingRouter.post("/create", createBooking);
bookingRouter.get("/seats/:showId", getOccupiedSeats);
bookingRouter.post("/pay", payForBooking);

export default bookingRouter;
