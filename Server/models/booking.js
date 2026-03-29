import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: { type: String, required: true, ref: "User" },
    show: { type: String, required: true, ref: "Show" },
    amount: { type: Number, required: true },
    bookedSeats: { type: Array, required: true },
    seatsBooked: { type: Number, default: 0 },
    watchCount: { type: Number, default: 0 },
    isPaid: { type: Boolean, required: true },
    paymentMethod: {
      type: String,
      enum: ["stripe", "esewa"],
      default: "stripe",
    },
    paymentTransactionId: { type: String },
    paymentReferenceId: { type: String },
    paymentLink: { type: String },
  },
  { timestamps: true },
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
