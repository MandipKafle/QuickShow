import React, { useState, useEffect } from "react";
// import { dummyBookingData } from "../assets/assets";
import Loading from "../components/Loading";
import BlurCircle from "../components/BlurCircle";
import timeFormat from "../lib/timeformat";
import { dateFormat } from "../lib/dateFormat";
// import { UserButton } from "@clerk/clerk-react";
import { useAppContext } from "../context/AppContext";

const MyBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY;

  const { axios, getToken, user, image_base_url } = useAppContext();

  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const handlePayment = async (bookingId) => {
    try {
      const { data } = await axios.post(
        "/api/booking/pay",
        { bookingId },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (data.success) {
        window.location.href = data.url;
      } else {
        console.error(data.message);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (user) {
      getMyBookings();
    }
  }, [user]);

  return !isLoading ? (
    <div className="relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]">
      <BlurCircle top="100px" left="100px" />
      <div>
        <BlurCircle bottom="0px" left="600px" />
      </div>
      <h1 className="text-lg font-semibold mb-4"></h1>

      {bookings.map((item, index) => (
        <div
          key={index}
          className="flex flex-col md:flex-row justify-between bg-primary/10 border border-primary/20 
                     rounded-lg mt-4 p-4 max-w-4xl"
        >
          <div className="flex items-center gap-4">
            {" "}
            <img
              src={image_base_url + item.show.movie.poster_path}
              alt=""
              className="w-36 h-24 object-cover object-bottom rounded-md flex-shrink-0"
            />
            <div className="flex flex-col justify-center">
              {" "}
              <p className="text-lg font-semibold">{item.show.movie.title}</p>
              <p className="text-gray-400 text-sm">
                {timeFormat(item.show.movie.runtime)}
              </p>
              <p className="text-gray-400 text-sm">
                {dateFormat(item.show.showDateTime)}
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-col justify-between text-right">
            {" "}
            <div className="flex items-center justify-end gap-4">
              {" "}
              <p className="text-2xl font-semibold mb-3">
                {currency}
                {item.amount}
              </p>
              {!item.isPaid && (
                <button
                  className="bg-primary px-4 py-1.5 mb-3 text-sm rounded-full font-medium cursor-pointer"
                  onClick={() => handlePayment(item._id)}
                >
                  Pay Now
                </button>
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
            </div>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <Loading />
  );
};

export default MyBookings;
