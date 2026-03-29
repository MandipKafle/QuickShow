import express from "express";
import { requireAuth } from "@clerk/express";
import {
  createBooking,
  getOccupiedSeats,
  payForBooking,
  startWatchingMovie,
  streamWatchedMovie,
  verifyEsewaPayment,
  verifyStripePayment,
} from "../controllers/bookingController.js";

const bookingRouter = express.Router();

bookingRouter.post("/create", requireAuth(), createBooking);
bookingRouter.get("/seats/:showId", getOccupiedSeats);
bookingRouter.post("/pay", requireAuth(), payForBooking);
bookingRouter.post("/watch", requireAuth(), startWatchingMovie);
bookingRouter.get("/watch/stream/:bookingId", streamWatchedMovie);
bookingRouter.post("/stripe/verify", requireAuth(), verifyStripePayment);
bookingRouter.get("/esewa/success", verifyEsewaPayment);

export default bookingRouter;
