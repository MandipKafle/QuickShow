import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import Loading from "../components/Loading";
import BlurCircle from "../components/BlurCircle";
import PaymentMethodModal from "../components/PaymentMethodModal";
import timeFormat from "../lib/timeformat";
import { dateFormat } from "../lib/dateFormat";
import formatCurrency from "../lib/formatCurrency";
import { redirectToPayment } from "../lib/paymentRedirect";
import { useAppContext } from "../context/AppContext";

const MyBookings = () => {
  const { axios, getToken, user, image_base_url } = useAppContext();

  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const getMyBookings = async () => {
    try {
      const { data } = await axios.get("/api/user/bookings", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setBookings(data.bookings);
      }
    } catch (error) {
      console.log(error);
    }

    setIsLoading(false);
  };

  const verifyStripePayment = async (bookingId, sessionId) => {
    const { data } = await axios.post(
      "/api/booking/stripe/verify",
      { bookingId, sessionId },
      { headers: { Authorization: `Bearer ${await getToken()}` } },
    );

    if (!data.success) {
      throw new Error(data.message || "Unable to verify payment");
    }
  };

  const handlePayment = async (paymentMethod) => {
    if (!selectedBooking) return;

    try {
      setIsSubmitting(true);

      const { data } = await axios.post(
        "/api/booking/pay",
        { bookingId: selectedBooking._id, paymentMethod },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (data.success) {
        redirectToPayment(data);
        return;
      }

      toast.error(data.message || "Unable to start payment");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
      setSelectedBooking(null);
    }
  };

  useEffect(() => {
    if (!user) return;

    const syncPaymentState = async () => {
      const paymentStatus = searchParams.get("payment");
      const paymentMethod = searchParams.get("method");
      const bookingId = searchParams.get("bookingId");
      const sessionId = searchParams.get("session_id");

      try {
        if (
          paymentStatus === "success" &&
          paymentMethod === "stripe" &&
          bookingId &&
          sessionId
        ) {
          await verifyStripePayment(bookingId, sessionId);
        }

        if (paymentStatus === "success") {
          toast.success(
            `${paymentMethod === "esewa" ? "eSewa" : "Payment"} completed successfully`,
          );
        } else if (paymentStatus === "failed") {
          toast.error(
            `${paymentMethod === "esewa" ? "eSewa" : "Payment"} was not completed`,
          );
        }
      } catch (error) {
        toast.error(error.message || "Unable to verify payment");
      } finally {
        await getMyBookings();

        if (paymentStatus || paymentMethod || bookingId || sessionId) {
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete("payment");
          nextParams.delete("method");
          nextParams.delete("bookingId");
          nextParams.delete("session_id");
          setSearchParams(nextParams, { replace: true });
        }
      }
    };

    syncPaymentState();
  }, [user, searchParams, setSearchParams]);

  const now = Date.now();
  const activeBookings = bookings.filter(
    (booking) => new Date(booking.show.showDateTime).getTime() >= now,
  );
  const bookingHistory = bookings.filter(
    (booking) => new Date(booking.show.showDateTime).getTime() < now,
  );

  const renderBookingCard = (item, index, isHistory = false) => (
    <div
      key={`${item._id}-${index}`}
      className={`mt-4 flex max-w-4xl flex-col justify-between rounded-lg border p-4 md:flex-row ${
        isHistory
          ? "border-white/10 bg-white/5"
          : "border-primary/20 bg-primary/10"
      }`}
    >
      <div className="flex items-center gap-4">
        <img
          src={image_base_url + item.show.movie.poster_path}
          alt=""
          className="h-24 w-36 flex-shrink-0 rounded-md object-cover object-bottom"
        />
        <div className="flex flex-col justify-center">
          <p className="text-lg font-semibold">{item.show.movie.title}</p>
          <p className="text-sm text-gray-400">
            {timeFormat(item.show.movie.runtime)}
          </p>
          <p className="text-sm text-gray-400">
            {dateFormat(item.show.showDateTime)}
          </p>
          {isHistory && (
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.2em] text-gray-500">
              Booking History
            </p>
          )}
        </div>
      </div>

      <div className="ml-auto flex flex-col justify-between text-right">
        <div className="flex items-center justify-end gap-4">
          <p className="mb-3 text-2xl font-semibold">
            {formatCurrency(item.amount)}
          </p>
          {!item.isPaid && !isHistory && (
            <button
              className="mb-3 cursor-pointer rounded-full bg-primary px-4 py-1.5 text-sm font-medium"
              onClick={() => setSelectedBooking(item)}
            >
              Pay Now
            </button>
          )}
          {item.isPaid && (
            <span className="mb-3 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              Paid
            </span>
          )}
          {!item.isPaid && isHistory && (
            <span className="mb-3 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              Expired
            </span>
          )}
        </div>
        <div className="text-sm">
          <p>
            <span className="text-gray-400">Total Tickets: </span>
            {item.bookedSeats.length}
          </p>
          <p>
            <span className="text-gray-400">Seat Number: </span>
            {item.bookedSeats.join(", ")}
          </p>
          {item.paymentMethod && (
            <p>
              <span className="text-gray-400">Payment Method: </span>
              {item.paymentMethod === "esewa" ? "eSewa" : "Stripe"}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return !isLoading ? (
    <div className="relative min-h-[80vh] px-6 pt-30 md:px-16 md:pt-40 lg:px-40">
      <BlurCircle top="100px" left="100px" />
      <div>
        <BlurCircle bottom="0px" left="600px" />
      </div>

      <div className="max-w-4xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">My Bookings</h1>
            <p className="mt-1 text-sm text-gray-400">
              Upcoming and unpaid bookings stay here until the show date passes.
            </p>
          </div>
          <p className="text-sm text-gray-500">
            {activeBookings.length} active
          </p>
        </div>

        {activeBookings.length > 0 ? (
          activeBookings.map((item, index) => renderBookingCard(item, index))
        ) : (
          <div className="mt-6 rounded-lg border border-white/10 bg-white/5 p-6 text-sm text-gray-400">
            No active bookings right now.
          </div>
        )}
      </div>

      <div className="mt-14 max-w-4xl">
        <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-xl font-semibold">Booking History</h2>
            <p className="mt-1 text-sm text-gray-400">
              Bookings automatically move here after the show time has passed.
            </p>
          </div>
          <p className="text-sm text-gray-500">
            {bookingHistory.length} past booking
            {bookingHistory.length === 1 ? "" : "s"}
          </p>
        </div>

        {bookingHistory.length > 0 ? (
          bookingHistory.map((item, index) =>
            renderBookingCard(item, index, true),
          )
        ) : (
          <div className="mt-6 rounded-lg border border-dashed border-white/10 bg-white/5 p-6 text-sm text-gray-400">
            Your past bookings will appear here once a show date expires.
          </div>
        )}
      </div>

      <PaymentMethodModal
        isOpen={Boolean(selectedBooking)}
        amount={selectedBooking?.amount}
        loading={isSubmitting}
        onClose={() => !isSubmitting && setSelectedBooking(null)}
        onConfirm={handlePayment}
      />
    </div>
  ) : (
    <Loading />
  );
};

export default MyBookings;
