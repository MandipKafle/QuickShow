import { Inngest } from "inngest";
import User from "../models/user.js";
import Booking from "../models/booking.js";
import Show from "../models/show.js";
import sendEmail from "../configs/nodeMailer.js";
// import Moive from "../models/movie.js";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "movie-ticket-booking" });

//Inngest function to save user data to a database
const syncUserCreation = inngest.createFunction(
  { id: "sync-user-from-clerk" },
  { event: "clerk/user.created" },
  async ({ event }) => {
    const { id, first_name, last_name, email_addresses, image_url } =
      event.data;
    const userData = {
      _id: id,
      email: email_addresses[0].email_address,
      name: first_name + " " + last_name,
      image: image_url,
    };
    await User.create(userData);
  },
);

//Inngest function to delete user from database
const syncUserDeletion = inngest.createFunction(
  { id: "delete-user-with-clerk" },
  { event: "clerk/user.deleted" },
  async ({ event }) => {
    const { id } = event.data;
    await User.findByIdAndDelete(id);
  },
);

//Inngest function to update user data in database
const syncUserUpdation = inngest.createFunction(
  { id: "update-user-from-clerk" },
  { event: "clerk/user.updated" },
  async ({ event }) => {
    const { id, first_name, last_name, email_addresses, image_url } =
      event.data;
    const userData = {
      _id: id,
      email: email_addresses[0].email_address,
      name: first_name + " " + last_name,
      image: image_url,
    };
    await User.findByIdAndUpdate(id, userData);
  },
);

//Inngest function to cancel booking and release seats of show after 10 minutes of booking created if payment is not made
const releaseSeatsAndDeleteBooking = inngest.createFunction(
  { id: "release-seats-delete-booking" },
  { event: "app/checkPayment" },
  async ({ event, step }) => {
    const runAt = new Date(
      new Date(event.data.createdAt).getTime() + 30 * 60 * 1000,
    );

    await step.sleepUntil("wait-for-30-minutes", runAt);

    await step.run("check-payment-status", async () => {
      const bookingId = event.data.bookingId;

      console.log("🔥 Inngest running for booking:", bookingId);

      const booking = await Booking.findOne({
        _id: bookingId,
        isPaid: false,
      });

      if (!booking) {
        console.log("✅ Booking already paid or deleted");
        return;
      }

      console.log("⚠️ Releasing seats:", booking.bookedSeats);

      const show = await Show.findById(booking.show);
      if (!show) return;

      booking.bookedSeats.forEach((seat) => {
        if (show.occupiedSeats?.[seat]) {
          delete show.occupiedSeats[seat];
        }
      });

      show.markModified("occupiedSeats");
      await show.save();

      await Booking.findByIdAndDelete(booking._id);
    });
  },
);

//Inngest function to send email when user books a show
const sendBookingConfirmationEmail = inngest.createFunction(
  { id: "send-booking-confirmation-email" },
  { event: "app/show.booked" },
  async ({ event, step }) => {
    const { bookingId } = event.data;

    const booking = await Booking.findById(bookingId)
      .populate({
        path: "show",
        populate: { path: "movie", model: "Movie" },
      })
      .populate("user");

    await sendEmail({
      to: booking.user.email,
      subject: `Payment Confirmation: "${booking.show.movie.title}" booked!`,
      body: `
        <div style="font-family: Arial, sans-serif; line-height:1.6; background:#f9fafb; padding:20px;">
          
          <div style="max-width:600px; margin:auto; background:white; padding:25px; border-radius:10px; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
            
            <h2 style="color:#333;">🎬 Hi ${booking.user.name},</h2>

            <p style="font-size:16px;">
              Your booking for 
              <strong style="color:#F84565;">"${booking.show.movie.title}"</strong> 
              has been <strong style="color:#22c55e;">successfully confirmed</strong>.
            </p>

            <div style="background:#f3f4f6; padding:15px; border-radius:8px; margin:20px 0;">
              
              <p style="margin:6px 0;">
                <strong>📅 Date:</strong> 
                ${new Date(booking.show.showDateTime).toLocaleDateString(
                  "en-US",
                  {
                    timeZone: "Asia/Kathmandu",
                  },
                )}
              </p>

              <p style="margin:6px 0;">
                <strong>⏰ Time:</strong> 
                ${new Date(booking.show.showDateTime).toLocaleTimeString(
                  "en-US",
                  {
                    timeZone: "Asia/Kathmandu",
                  },
                )}
              </p>

              <p style="margin:6px 0;">
                <strong>🎟 Seats:</strong> ${booking.bookedSeats.join(", ")}
              </p>

            </div>

            <p style="font-size:15px;">
              Grab your popcorn 🍿 and enjoy the show!
            </p>

            <hr style="margin:25px 0; border:none; border-top:1px solid #eee;" />

            <p style="font-size:14px; color:#666;">
              Thanks for booking with us.<br/>
              <strong>QuickShow Team</strong>
            </p>

          </div>

        </div>
        `,
    });
  },
);

// Create an empty array where we'll export future Inngest functions
export const functions = [
  syncUserCreation,
  syncUserDeletion,
  syncUserUpdation,
  releaseSeatsAndDeleteBooking,
  sendBookingConfirmationEmail,
];
