import Stripe from "stripe";
import crypto from "crypto";
import fs from "fs";
import path from "path";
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

const getStripeInstance = () => new Stripe(process.env.STRIPE_SECRET_KEY);
const supportedPaymentMethods = ["stripe", "esewa"];
const localVideoRoot = path.join(process.cwd(), "uploads", "videos");
const watchTokenSecret = process.env.WATCH_TOKEN_SECRET || "quickshow-watch-secret";
const watchTokenLifetimeMs = 1000 * 60 * 30;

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

const isLocalhostUrl = (url) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(url || "");

const isDeployed = Boolean(
  process.env.VERCEL || process.env.NODE_ENV === "production",
);

const getServerBaseUrl = (req) => {
  const configured = process.env.SERVER_URL;

  if (configured && !(isDeployed && isLocalhostUrl(configured))) {
    return configured;
  }

  const protocol = req.headers["x-forwarded-proto"] || req.protocol;
  return `${protocol}://${req.get("host")}`;
};

const getClientBaseUrl = (req) => {
  const origin = req.headers.origin;
  const configured = process.env.CLIENT_URL;

  if (origin && origin !== "null" && !(isDeployed && isLocalhostUrl(origin))) {
    return origin;
  }

  if (configured && !(isDeployed && isLocalhostUrl(configured))) {
    return configured;
  }

  return origin || configured || "http://localhost:5173";
};

const getEsewaClientBaseUrl = (req, rawClientUrl) => {
  const fromQuery =
    typeof rawClientUrl === "string" ? rawClientUrl.split("?data=")[0] : "";
  const candidates = [fromQuery, req.headers.origin, process.env.CLIENT_URL];

  const usable = candidates.find(
    (url) =>
      url && url !== "null" && !(isDeployed && isLocalhostUrl(url)),
  );

  return usable || fromQuery || process.env.CLIENT_URL || getServerBaseUrl(req);
};

const getPaymentMethod = (paymentMethod) =>
  supportedPaymentMethods.includes(paymentMethod) ? paymentMethod : "stripe";

const getSeatLimit = (booking) =>
  Number(booking?.seatsBooked || booking?.bookedSeats?.length || 0);

const isExternalVideoUrl = (videoUrl) => /^https?:\/\//i.test(videoUrl || "");

const signWatchPayload = (payload) => {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", watchTokenSecret)
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
};

const verifyWatchToken = (token) => {
  if (!token || !token.includes(".")) {
    throw new Error("Invalid watch token");
  }

  const [encodedPayload, signature] = token.split(".");
  const expectedSignature = crypto
    .createHmac("sha256", watchTokenSecret)
    .update(encodedPayload)
    .digest("base64url");

  if (signature !== expectedSignature) {
    throw new Error("Invalid watch token");
  }

  const payload = JSON.parse(
    Buffer.from(encodedPayload, "base64url").toString("utf-8"),
  );

  if (!payload.exp || payload.exp < Date.now()) {
    throw new Error("Watch token expired");
  }

  return payload;
};

const getPlaybackUrl = ({ req, bookingId, userId, videoUrl }) => {
  if (!videoUrl) return "";

  if (isExternalVideoUrl(videoUrl)) {
    return videoUrl;
  }

  const token = signWatchPayload({
    bookingId,
    userId,
    videoUrl,
    exp: Date.now() + watchTokenLifetimeMs,
  });

  return `${getServerBaseUrl(req)}/api/booking/watch/stream/${bookingId}?token=${encodeURIComponent(token)}`;
};

const getVideoContentType = (filePath) => {
  const extension = path.extname(filePath).toLowerCase();

  switch (extension) {
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".ogg":
    case ".ogv":
      return "video/ogg";
    case ".mov":
      return "video/quicktime";
    case ".m3u8":
      return "application/vnd.apple.mpegurl";
    default:
      return "application/octet-stream";
  }
};

const createStripeCheckoutSession = async ({
  booking,
  movieTitle,
  successUrl,
  cancelUrl,
}) =>
  getStripeInstance().checkout.sessions.create({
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
      seatsBooked: selectedSeats.length,
      watchCount: 0,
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

    const clientBaseUrl = getEsewaClientBaseUrl(req, rawClientUrl);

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

    let statusResponse;
    try {
      statusResponse = await verifyEsewaTransactionStatus({
        productCode: decodedData.product_code,
        totalAmount: decodedData.total_amount,
        transactionUuid: decodedData.transaction_uuid,
        statusUrl: esewaConfig.statusUrl,
      });
    } catch (statusError) {
      console.error("eSewa status check error:", statusError.message);

      if (statusError.response) {
        return res.redirect(`${clientBaseUrl}/my-bookings?payment=failed&method=esewa`);
      }
    }

    if (statusResponse && statusResponse.status !== "COMPLETE") {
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
    const clientBaseUrl = getEsewaClientBaseUrl(req, req.query.clientUrl);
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

    const session = await getStripeInstance().checkout.sessions.retrieve(
      sessionId,
    );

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

export const startWatchingMovie = async (req, res) => {
  try {
    const { userId } = req.auth();
    if (await isAdminUser(userId)) {
      return res.json({
        success: false,
        message: "Admins do not have booking watch access",
      });
    }

    const { bookingId } = req.body;
    if (!bookingId) {
      return res.json({ success: false, message: "Booking id is required" });
    }

    const existingBooking = await Booking.findOne({
      _id: bookingId,
      user: userId,
      isPaid: true,
    }).populate({
      path: "show",
      populate: { path: "movie" },
    });

    if (!existingBooking) {
      return res.json({
        success: false,
        message: "Booking not found or access denied",
      });
    }

    const seatsBooked = getSeatLimit(existingBooking);
    if (!seatsBooked) {
      return res.json({
        success: false,
        message: "This booking has no watch access available",
      });
    }

    const rawVideoUrl = existingBooking.show?.movie?.videoUrl?.trim?.() || "";
    if (!rawVideoUrl) {
      return res.json({
        success: false,
        message: "Video is not available for this movie yet",
      });
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        user: userId,
        isPaid: true,
        $or: [{ watchCount: { $exists: false } }, { watchCount: { $lt: seatsBooked } }],
      },
      {
        $inc: { watchCount: 1 },
        $set: { seatsBooked },
      },
      { new: true },
    ).populate({
      path: "show",
      populate: { path: "movie" },
    });

    if (!updatedBooking) {
      return res.json({
        success: false,
        message: "Watch limit reached for this booking",
      });
    }

    return res.json({
      success: true,
      videoUrl: getPlaybackUrl({
        req,
        bookingId: updatedBooking._id.toString(),
        userId,
        videoUrl: rawVideoUrl,
      }),
      booking: {
        _id: updatedBooking._id,
        watchCount: updatedBooking.watchCount,
        seatsBooked,
      },
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

export const streamWatchedMovie = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { token } = req.query;
    const payload = verifyWatchToken(token);

    if (payload.bookingId !== bookingId) {
      return res.status(403).json({ success: false, message: "Invalid access token" });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: payload.userId,
      isPaid: true,
    }).populate({
      path: "show",
      populate: { path: "movie" },
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const videoUrl = booking.show?.movie?.videoUrl || "";
    if (!videoUrl || isExternalVideoUrl(videoUrl) || videoUrl !== payload.videoUrl) {
      return res.status(403).json({ success: false, message: "Video access denied" });
    }

    const relativeVideoPath = videoUrl.replace(/^[/\\]+/, "");
    const absoluteVideoPath = path.resolve(process.cwd(), relativeVideoPath);
    const normalizedRoot = path.resolve(localVideoRoot);

    if (!absoluteVideoPath.startsWith(normalizedRoot)) {
      return res.status(403).json({ success: false, message: "Video path is invalid" });
    }

    const stats = await fs.promises.stat(absoluteVideoPath);
    const range = req.headers.range;
    const contentType = getVideoContentType(absoluteVideoPath);

    if (range) {
      const [startPart, endPart] = range.replace(/bytes=/, "").split("-");
      const start = Number(startPart);
      const end = endPart ? Number(endPart) : stats.size - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= stats.size) {
        return res.status(416).end();
      }

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stats.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=0, no-store",
      });

      fs.createReadStream(absoluteVideoPath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      "Content-Length": stats.size,
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=0, no-store",
    });

    fs.createReadStream(absoluteVideoPath).pipe(res);
  } catch (error) {
    console.log(error.message);
    res.status(403).json({ success: false, message: error.message });
  }
};
