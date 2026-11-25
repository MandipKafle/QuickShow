import Stripe from "stripe";
import { inngest } from "../inngest/index.js";
import { markBookingAsPaid } from "../utils/paymentHelpers.js";

export const stripeWebhooks = async (req, res) => {
  const sig = req.headers["stripe-signature"];

  let event;

  try {
    const stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY);

    event = stripeInstance.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    console.log("Webhook signature verification failed.");
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log("Event received:", event.type);

  try {
    console.log(event.type);
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const { bookingId } = session.metadata;

        const result = await markBookingAsPaid(bookingId, {
          paymentMethod: "stripe",
          paymentReferenceId: session.payment_intent || session.id,
        });

        if (result && !result.wasPaid) {
          await inngest.send({
            name: "app/show.booked",
            data: { bookingId },
          });
        }

        console.log("Booking marked as paid:", bookingId);
        break;
      }

      default:
        console.log("Unhandled event type:", event.type);
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    res.status(500).send("Server error");
  }
};
