import { StarIcon } from "lucide-react";
import React from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import timeFormat from "../lib/timeformat";
import { useAppContext } from "../context/AppContext";

const MovieCard = ({ movie }) => {
  const navigate = useNavigate();

  const { image_base_url, isAdmin } = useAppContext();
  return (
    <div className="flex flex-col justify-between p-3 bg-gray-800 rounded-2xl hover:-translate-y-1 transition duration-300 w-66">
      <img
        src={image_base_url + movie.backdrop_path}
        alt=""
        className="rounded-lg h-52 w-full object-cover object-right-bottom cursor-pointer"
        onClick={() => {
          navigate(`/movies/${movie._id}`);
          scrollTo(0, 0);
        }}
      />
      <p className="font-semibold mt-2 truncate">{movie.title}</p>
      <p className="text-sm text-gray-400 mt-2">
        {new Date(movie.release_date).getFullYear()} •
        {movie.genres
          .slice(0, 2)
          .map((genre) => genre.name)
          .join(" | ")}
        • {timeFormat(movie.runtime)}
      </p>

      <div className="flex items-center justify-between mt-4 pb-3">
        <button
          className={`rounded-full px-4 py-2 text-xs font-medium transition ${
            isAdmin
              ? "cursor-not-allowed bg-gray-700 text-gray-400"
              : "bg-primary hover:bg-primary-dull curosr-pointer"
          }`}
          onClick={() => {
            if (isAdmin) {
              toast.error("Admins cannot book tickets");
              return;
            }
            navigate(`/movies/${movie._id}`);
            scrollTo(0, 0);
          }}
        >
          {isAdmin ? "Admin View" : "Buy Tickets"}
        </button>
        <p className="flex items-center gap-1 text-sm text-gray-400 mt-1 pr-1">
          <StarIcon className="w-4 h-4 text-primary fill-primary" />{" "}
          {movie.vote_average.toFixed(1)}
        </p>
      </div>
    </div>
  );
};

export default MovieCard;
