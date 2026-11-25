import crypto from "crypto";
import axios from "axios";
import Booking from "../models/booking.js";
import Show from "../models/show.js";

const DEFAULT_ESEWA_PRODUCT_CODE = "EPAYTEST";
const DEFAULT_ESEWA_SECRET_KEY = "8gBm/:&EnhH.1/q(";
const DEFAULT_ESEWA_FORM_URL = "https://rc-epay.esewa.com.np/api/epay/main/v2/form";
const DEFAULT_ESEWA_STATUS_URL =
  "https://rc.esewa.com.np/api/epay/transaction/status/";

export const getEsewaConfig = () => ({
  productCode: process.env.ESEWA_PRODUCT_CODE || DEFAULT_ESEWA_PRODUCT_CODE,
  secretKey: process.env.ESEWA_SECRET_KEY || DEFAULT_ESEWA_SECRET_KEY,
  formUrl: process.env.ESEWA_FORM_URL || DEFAULT_ESEWA_FORM_URL,
  statusUrl: process.env.ESEWA_STATUS_URL || DEFAULT_ESEWA_STATUS_URL,
});

export const normalizeNprAmount = (amount) =>
  Math.max(Math.ceil(Number(amount)), 1);

export const isSameCurrencyAmount = (leftAmount, rightAmount) =>
  Number(leftAmount) === Number(rightAmount);

export const generateEsewaSignature = (signedFieldNames, data, secretKey) => {
  const message = signedFieldNames
    .split(",")
    .map((fieldName) => `${fieldName}=${data[fieldName]}`)
    .join(",");

  return crypto
    .createHmac("sha256", secretKey)
    .update(message)
    .digest("base64");
};

export const verifyEsewaResponseSignature = (responseData, secretKey) => {
  if (!responseData?.signed_field_names || !responseData?.signature) {
    return false;
  }

  const expectedSignature = generateEsewaSignature(
    responseData.signed_field_names,
    responseData,
    secretKey,
  );

  return expectedSignature === responseData.signature;
};

export const getEsewaSecretKeyCandidates = (secretKey) => {
  const candidates = new Set([secretKey]);

  if (secretKey && !secretKey.endsWith("(")) {
    candidates.add(`${secretKey}(`);
  }

  if (secretKey?.endsWith("(")) {
    candidates.add(secretKey.slice(0, -1));
  }

  return Array.from(candidates).filter(Boolean);
};

export const verifyEsewaTransactionStatus = async ({
  productCode,
  totalAmount,
  transactionUuid,
  statusUrl,
}) => {
  const { data } = await axios.get(statusUrl, {
    params: {
      product_code: productCode,
      total_amount: totalAmount,
      transaction_uuid: transactionUuid,
    },
    timeout: 8000,
  });

  return data;
};

export const releaseSeatsForBooking = async (bookingId) => {
  const booking = await Booking.findOne({ _id: bookingId, isPaid: false });
  if (!booking) return null;

  const show = await Show.findById(booking.show);
  if (!show) {
    await Booking.findByIdAndDelete(booking._id);
    return booking;
  }

  booking.bookedSeats.forEach((seat) => {
    if (show.occupiedSeats?.[seat]) {
      delete show.occupiedSeats[seat];
    }
  });

  show.markModified("occupiedSeats");
  await show.save();
  await Booking.findByIdAndDelete(booking._id);

  return booking;
};

export const markBookingAsPaid = async (bookingId, updates = {}) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) return null;

  const wasPaid = booking.isPaid;

  booking.isPaid = true;
  booking.paymentLink = "";

  Object.entries(updates).forEach(([key, value]) => {
    booking[key] = value;
  });

  await booking.save();

  return { booking, wasPaid };
};
