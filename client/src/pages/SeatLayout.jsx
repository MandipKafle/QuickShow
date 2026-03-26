import React, { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { ArrowRight, Clock } from "lucide-react";
import toast from "react-hot-toast";
import { assets } from "../assets/assets";
import Loading from "../components/Loading";
import BlurCircle from "../components/BlurCircle";
import PaymentMethodModal from "../components/PaymentMethodModal";
import formatCurrency from "../lib/formatCurrency";
import isoTimeFormat from "../lib/isoTimeFormat";
import { redirectToPayment } from "../lib/paymentRedirect";
import { useAppContext } from "../context/AppContext";

const SeatLayout = () => {
  const groupRows = [
    ["A", "B"],
    ["C", "D"],
    ["E", "F"],
    ["G", "H"],
    ["I", "J"],
  ];

  const { id, date } = useParams();
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [show, setShow] = useState(null);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const { axios, getToken, user, isAdmin } = useAppContext();

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/api/show/${id}`);
      if (data.success) {
        setShow(data);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast("Please select time first");
    }

    if (!selectedSeats.includes(seatId) && selectedSeats.length > 4) {
      return toast("You can only select 5 seats");
    }

    if (occupiedSeats.includes(seatId)) {
      return toast("This seat is already booked!");
    }

    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((seat) => seat !== seatId)
        : [...prev, seatId],
    );
  };

  const renderSeats = (row, count = 9) => (
    <div key={row} className="mt-2 flex gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}${i + 1}`;
          return (
            <button
              key={seatId}
              onClick={() => handleSeatClick(seatId)}
              className={`h-8 w-8 cursor-pointer rounded border border-primary/60 ${
                selectedSeats.includes(seatId) && "bg-primary text-white"
              } ${occupiedSeats.includes(seatId) && "opacity-50"}`}
            >
              {seatId}
            </button>
          );
        })}
      </div>
    </div>
  );

  const getOccupiedSeats = async () => {
    try {
      const { data } = await axios.get(
        `/api/booking/seats/${selectedTime.showId}`,
      );

      if (data.success) {
        setOccupiedSeats(data.occupiedSeats);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const bookTickets = async (paymentMethod) => {
    try {
      if (!user) return toast.error("Please login to proceed!");
      if (!selectedTime || !selectedSeats.length) {
        return toast.error("Please select a time and seats");
      }

      setIsSubmitting(true);

      const { data } = await axios.post(
        "/api/booking/create",
        { showId: selectedTime.showId, selectedSeats, paymentMethod },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (data.success) {
        redirectToPayment(data);
        return;
      }

      toast.error(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
      setIsPaymentModalOpen(false);
    }
  };

  useEffect(() => {
    getShow();
  }, []);

  useEffect(() => {
    if (selectedTime) {
      getOccupiedSeats();
    }
  }, [selectedTime]);

  const totalAmount =
    show && selectedSeats.length && selectedTime
      ? selectedTime.showPrice * selectedSeats.length
      : 0;

  if (isAdmin) {
    return <Navigate to="/movies" replace />;
  }

  return show ? (
    <div className="flex flex-col px-6 py-30 md:flex-row md:px-16 md:pt-50 lg:px-40">
      <div className="h-max w-60 rounded-lg border border-primary/20 bg-primary/10 py-10 md:sticky md:top-30">
        <p className="px-6 text-lg font-semibold">Available Timings</p>
        <div className="mt-5 space-y-1">
          {show.dateTime[date]?.map((item) => (
            <div
              key={item.time}
              onClick={() => setSelectedTime(item)}
              className={`w-max cursor-pointer rounded-r-md px-6 py-2 transition ${
                selectedTime?.time === item.time
                  ? "bg-primary text-white"
                  : "hover:bg-primary/20"
              } flex items-center gap-2`}
            >
              <Clock className="h-4 w-4" />
              <p className="text-sm">{isoTimeFormat(item.time)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative flex flex-1 flex-col items-center max-md:mt-16">
        <BlurCircle top="-100px" left="100px" />
        <BlurCircle top="0px" right="0px" />
        <h1 className="mb-4 text-2xl font-semibold">Select Your Seat</h1>
        <img src={assets.screenImage} alt="screen" />
        <p className="mb-6 text-sm text-gray-400">SCREEN SIDE</p>
        <div className="mt-10 flex flex-col items-center text-xs text-gray-300">
          <div className="mb-6 grid grid-cols-2 gap-8 md:grid-cols-1 md:gap-2">
            {groupRows[0].map((row) => renderSeats(row))}
          </div>
          <div className="grid grid-cols-2 gap-11">
            {groupRows.slice(1).map((group, idx) => (
              <div key={idx}>{group.map((row) => renderSeats(row))}</div>
            ))}
          </div>
        </div>

        <div className="mt-10 text-center">
          <p className="text-sm text-gray-400">Selected seats</p>
          <p className="mt-1 font-medium">
            {selectedSeats.length ? selectedSeats.join(", ") : "None"}
          </p>
          <p className="mt-2 text-sm text-gray-400">
            Total: {formatCurrency(totalAmount || 0)}
          </p>
        </div>

        <button
          onClick={() => {
            if (!user) {
              toast.error("Please login to proceed!");
              return;
            }

            if (!selectedTime || !selectedSeats.length) {
              toast.error("Please select a time and seats");
              return;
            }

            setIsPaymentModalOpen(true);
          }}
          className="mt-20 flex cursor-pointer items-center gap-1 rounded-full bg-primary px-10 py-3 text-sm font-medium transition hover:bg-primary-dull active:scale-95"
        >
          Proceed to Checkout <ArrowRight strokeWidth={3} className="h-4 w-4" />
        </button>
      </div>

      <PaymentMethodModal
        isOpen={isPaymentModalOpen}
        amount={totalAmount}
        loading={isSubmitting}
        onClose={() => !isSubmitting && setIsPaymentModalOpen(false)}
        onConfirm={bookTickets}
      />
    </div>
  ) : (
    <Loading />
  );
};

export default SeatLayout;
