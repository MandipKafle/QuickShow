import React, { useState } from "react";
import BlurCircle from "./BlurCircle";
import { ChevronLeft as ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

const DateSelect = ({ dateTime, id }) => {
  const navigate = useNavigate();
  const { isAdmin } = useAppContext();
  const [selected, setSelected] = useState(null);
  const onBookHandler = () => {
    if (isAdmin) {
      return toast.error("Admins cannot book tickets");
    }
    if (!selected) {
      return toast("Please select a date");
    }
    navigate(`/movies/${id}/${selected}`);
    scrollTo(0, 0);
  };
  return (
    <div id="dateSelect" className="pt-30">
      <div className="flex flex-col md:flex-row items-center justify-between gap-10 relative p-8 bg-primary/10 border border-primary/20 rounded-lg">
        <BlurCircle top="-100px" left="-100px"></BlurCircle>
        <BlurCircle top="100px" right="0px"></BlurCircle>
        <div>
          <p className="text-lg font-semibold">Choose Date</p>
          <div className="flex items-center gap-6 text-sm mt-5">
            <ChevronLeftIcon width={28} />
            <span className="grid grid-cols-3 md:flex flex-wrap md:max-w-lg gap-4">
              {Object.keys(dateTime).map((date) => (
                <button
                  key={date}
                  className={`flex flex-cols items-center justify-center h-14 w-14 aspect-square rounded cursor-pointer ${
                    selected === date
                      ? "bg-primary text white"
                      : "border border-primary/70"
                  }`}
                  onClick={() => setSelected(date)}
                >
                  <span>{new Date(date).getDate()}</span>
                  <span>
                    {new Date(date).toLocaleDateString("en-US", {
                      month: "short",
                    })}
                  </span>
                </button>
              ))}
            </span>
            <ChevronRightIcon width={28} />
          </div>
        </div>
        <button
          className={`mt-6 rounded px-8 py-2 transition-all ${
            isAdmin
              ? "cursor-not-allowed bg-gray-700 text-gray-400"
              : "cursor-pointer bg-primary text-white hover:bg-primary/90"
          }`}
          onClick={onBookHandler}
        >
          {isAdmin ? "Admin Cannot Book" : "Book Now"}
        </button>
      </div>
    </div>
  );
};

export default DateSelect;
