import Stripe from "stripe";
import { inngest } from "../inngest/index.js";
import Booking from "../models/booking.js";
import Show from "../models/show.js";
import { isAdminUser } from "../middleware/auth.js";
import {
  generateEsewaSignature,
  getEsewaSecretKeyCandidates,
  getEsewaConfig,
  isSameCurrencyAmount,
  markBookingAsPaid,
  normalizeNprAmount,
  verifyEsewaResponseSignature,
  verifyEsewaTransactionStatus,
} from "../utils/paymentHelpers.js";

const stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY);
const supportedPaymentMethods = ["stripe", "esewa"];

const checkSeatsAvailability = async (showId, selectedSeats) => {
  try {
    const showData = await Show.findById(showId);
    if (!showData) return false;

    const occupiedSeats = showData.occupiedSeats;
    const isAnySeatTaken = selectedSeats.some((seat) => occupiedSeats[seat]);

    return !isAnySeatTaken;
  } catch (error) {
    console.log(error.message);
    return false;
  }
};

const getServerBaseUrl = (req) => {
  if (process.env.SERVER_URL) return process.env.SERVER_URL;

  const protocol = req.headers["x-forwarded-proto"] || req.protocol;
  return `${protocol}://${req.get("host")}`;
};

const getClientBaseUrl = (req) => req.headers.origin || process.env.CLIENT_URL;

const getPaymentMethod = (paymentMethod) =>
  supportedPaymentMethods.includes(paymentMethod) ? paymentMethod : "stripe";

const createStripeCheckoutSession = async ({
  booking,
  movieTitle,
  successUrl,
  cancelUrl,
}) =>
  stripeInstance.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "npr",
          product_data: {
            name: movieTitle,
          },
          unit_amount: Math.round(Number(booking.amount) * 100),
        },
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      bookingId: booking._id.toString(),
    },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  });

const buildEsewaPaymentData = async ({ booking, req }) => {
  const esewaConfig = getEsewaConfig();
  const clientBaseUrl = getClientBaseUrl(req);
  const serverBaseUrl = getServerBaseUrl(req);
  const transactionUuid = `${booking._id}-${Date.now()}`;
  const signedFieldNames = "total_amount,transaction_uuid,product_code";
  const totalAmount = normalizeNprAmount(booking.amount).toString();

  const fields = {
    amount: totalAmount,
    tax_amount: "0",
    total_amount: totalAmount,
    transaction_uuid: transactionUuid,
    product_code: esewaConfig.productCode,
    product_service_charge: "0",
    product_delivery_charge: "0",
    success_url: `${serverBaseUrl}/api/booking/esewa/success?bookingId=${booking._id}&clientUrl=${encodeURIComponent(clientBaseUrl)}`,
    failure_url: `${clientBaseUrl}/my-bookings?payment=failed&method=esewa`,
    signed_field_names: signedFieldNames,
  };

  fields.signature = generateEsewaSignature(
    signedFieldNames,
    fields,
    esewaConfig.secretKey,
  );

  booking.paymentMethod = "esewa";
  booking.paymentTransactionId = transactionUuid;
  booking.paymentLink = esewaConfig.formUrl;
  await booking.save();

  return {
    provider: "esewa",
    url: esewaConfig.formUrl,
    fields,
  };
};

const createPaymentSession = async ({ booking, req, movieTitle, paymentMethod }) => {
  const clientBaseUrl = getClientBaseUrl(req);

  if (paymentMethod === "esewa") {
    return buildEsewaPaymentData({ booking, req });
  }

  const session = await createStripeCheckoutSession({
    booking,
    movieTitle,
    successUrl: `${clientBaseUrl}/my-bookings?payment=success&method=stripe&bookingId=${booking._id}&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${clientBaseUrl}/my-bookings`,
  });

  booking.paymentMethod = "stripe";
  booking.paymentLink = session.url;
  booking.paymentTransactionId = "";
  await booking.save();

  return {
    provider: "stripe",
    url: session.url,
  };
};

export const createBooking = async (req, res) => {
  try {
    const { userId } = req.auth();
    if (await isAdminUser(userId)) {
      return res.json({
        success: false,
        message: "Admins cannot book tickets",
      });
    }

    const { showId, selectedSeats, paymentMethod } = req.body;

    const isAvailable = await checkSeatsAvailability(showId, selectedSeats);

    if (!isAvailable) {
      return res.json({
        success: false,
        message: "Selected Seats Are Not Available",
      });
    }

    const showData = await Show.findById(showId).populate("movie");

    const booking = await Booking.create({
      user: userId,
      show: showId,
      amount: showData.showPrice * selectedSeats.length,
      bookedSeats: selectedSeats,
      isPaid: false,
      paymentMethod: getPaymentMethod(paymentMethod),
    });

    selectedSeats.forEach((seat) => {
      showData.occupiedSeats[seat] = userId;
    });

    showData.markModified("occupiedSeats");
    await showData.save();

    const paymentSession = await createPaymentSession({
      booking,
      req,
      movieTitle: showData.movie.title,
      paymentMethod: getPaymentMethod(paymentMethod),
    });

    await inngest.send({
      name: "app/checkPayment",
      data: {
        bookingId: booking._id.toString(),
        createdAt: booking.createdAt,
      },
    });

    res.json({
      success: true,
      ...paymentSession,
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const payForBooking = async (req, res) => {
  try {
    const { userId } = req.auth();
    if (await isAdminUser(userId)) {
      return res.json({
        success: false,
        message: "Admins cannot pay for bookings",
      });
    }

    const { bookingId, paymentMethod } = req.body;

    const booking = await Booking.findById(bookingId).populate({
      path: "show",
      populate: { path: "movie" },
    });

    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }

    if (booking.user !== userId) {
      return res.json({ success: false, message: "Unauthorized access" });
    }

    if (booking.isPaid) {
      return res.json({ success: false, message: "Already paid" });
    }

    const paymentSession = await createPaymentSession({
      booking,
      req,
      movieTitle: booking.show.movie.title,
      paymentMethod: getPaymentMethod(paymentMethod),
    });

    res.json({
      success: true,
      ...paymentSession,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const verifyEsewaPayment = async (req, res) => {
  try {
    const { bookingId } = req.query;
    const rawClientUrl = req.query.clientUrl;
    let encodedData = req.query.data || req.body?.data;

    if (!encodedData && typeof rawClientUrl === "string") {
      const clientUrlParts = rawClientUrl.split("?data=");
      if (clientUrlParts.length > 1) {
        encodedData = clientUrlParts.slice(1).join("?data=");
      }
    }

    const clientBaseUrl =
      (typeof rawClientUrl === "string" ? rawClientUrl.split("?data=")[0] : "") ||
      process.env.CLIENT_URL ||
      getServerBaseUrl(req);

    if (!bookingId || !encodedData) {
      console.log("eSewa success callback missing bookingId or data", {
        bookingId,
        query: req.query,
        body: req.body,
      });
      return res.redirect(`${clientBaseUrl}/my-bookings?payment=failed&method=esewa`);
    }

    const decodedData = JSON.parse(
      Buffer.from(encodedData, "base64").toString("utf-8"),
    );

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      console.log("eSewa callback booking not found", { bookingId, decodedData });
      return res.redirect(`${clientBaseUrl}/my-bookings?payment=failed&method=esewa`);
    }

    const esewaConfig = getEsewaConfig();
    const expectedTotalAmount = normalizeNprAmount(booking.amount).toString();
    const isSignatureValid = getEsewaSecretKeyCandidates(
      esewaConfig.secretKey,
    ).some((secretKey) =>
      verifyEsewaResponseSignature(decodedData, secretKey),
    );

    if (
      !isSignatureValid ||
      decodedData.status !== "COMPLETE" ||
      !isSameCurrencyAmount(decodedData.total_amount, expectedTotalAmount) ||
      decodedData.transaction_uuid !== booking.paymentTransactionId
    ) {
      console.log("eSewa verification failed", {
        bookingId,
        decodedData,
        expectedTotalAmount,
        storedTransactionId: booking.paymentTransactionId,
        isSignatureValid,
      });
      return res.redirect(`${clientBaseUrl}/my-bookings?payment=failed&method=esewa`);
    }

    const statusResponse = await verifyEsewaTransactionStatus({
      productCode: decodedData.product_code,
      totalAmount: decodedData.total_amount,
      transactionUuid: decodedData.transaction_uuid,
      statusUrl: esewaConfig.statusUrl,
    });

    if (statusResponse.status !== "COMPLETE") {
      console.log("eSewa status check failed", { bookingId, statusResponse });
      return res.redirect(`${clientBaseUrl}/my-bookings?payment=failed&method=esewa`);
    }

    const result = await markBookingAsPaid(bookingId, {
      paymentMethod: "esewa",
      paymentTransactionId: decodedData.transaction_uuid,
      paymentReferenceId:
        statusResponse.ref_id ||
        statusResponse.refId ||
        decodedData.transaction_code ||
        "",
    });

    if (result && !result.wasPaid) {
      await inngest.send({
        name: "app/show.booked",
        data: { bookingId },
      });
    }

    console.log("eSewa booking marked as paid", {
      bookingId,
      transactionUuid: decodedData.transaction_uuid,
      referenceId:
        statusResponse.ref_id ||
        statusResponse.refId ||
        decodedData.transaction_code ||
        "",
    });

    return res.redirect(
      `${clientBaseUrl}/my-bookings?payment=success&method=esewa`,
    );
  } catch (error) {
    console.log(error.message);
    const clientBaseUrl =
      req.query.clientUrl || process.env.CLIENT_URL || getServerBaseUrl(req);
    return res.redirect(`${clientBaseUrl}/my-bookings?payment=failed&method=esewa`);
  }
};

export const verifyStripePayment = async (req, res) => {
  try {
    const { userId } = req.auth();
    if (await isAdminUser(userId)) {
      return res.json({
        success: false,
        message: "Admins do not have bookings",
      });
    }

    const { bookingId, sessionId } = req.body;

    if (!bookingId || !sessionId) {
      return res.json({
        success: false,
        message: "Missing bookingId or sessionId",
      });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }

    if (booking.user !== userId) {
      return res.json({ success: false, message: "Unauthorized access" });
    }

    if (booking.isPaid) {
      return res.json({ success: true, message: "Booking already paid" });
    }

    const session = await stripeInstance.checkout.sessions.retrieve(sessionId);

    if (
      session.metadata?.bookingId !== bookingId ||
      session.payment_status !== "paid"
    ) {
      return res.json({
        success: false,
        message: "Stripe payment is not completed",
      });
    }

    const result = await markBookingAsPaid(bookingId, {
      paymentMethod: "stripe",
      paymentReferenceId: session.payment_intent || session.id,
      paymentTransactionId: session.id,
    });

    if (result && !result.wasPaid) {
      await inngest.send({
        name: "app/show.booked",
        data: { bookingId },
      });
    }

    return res.json({ success: true, message: "Payment verified" });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

export const getOccupiedSeats = async (req, res) => {
  try {
    const { showId } = req.params;
    const showData = await Show.findById(showId);

    const occupiedSeats = Object.keys(showData.occupiedSeats);

    res.json({ success: true, occupiedSeats });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
