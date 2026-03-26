import React, { useEffect, useState } from "react";
import { ArrowRight, Calendar1Icon, ClockIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";

const HeroSection = () => {
  const { shows, image_base_url } = useAppContext();
  const [featuredMovie, setFeaturedMovie] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (shows.length > 0) {
      // 🎲 Pick random movie (or use shows[0] if you want fixed)
      const randomMovie = shows[Math.floor(Math.random() * shows.length)];
      setFeaturedMovie(randomMovie);
    }
  }, [shows]);

  if (!featuredMovie) return null;

  return (
    <div
      className="flex flex-col items-start justify-center gap-4 px-6 md:px-16 lg:px-36 bg-cover bg-center h-screen"
      style={{
        backgroundImage: `url(${image_base_url}${featuredMovie.backdrop_path})`,
      }}
    >
      <h1 className="text-5xl md:text-[70px] md:leading-18 font-semibold max-w-110">
        {featuredMovie.title}
      </h1>

      <div className="flex items-center gap-4 text-gray-300">
        <span>{featuredMovie.genres?.map((g) => g.name).join(" | ")}</span>

        <div className="flex items-center gap-1">
          <Calendar1Icon className="w-4.5 h-4.5" />
          {featuredMovie.release_date?.split("-")[0]}
        </div>

        <div className="flex items-center gap-1">
          <ClockIcon className="w-4.5 h-4.5" />
          {featuredMovie.runtime} min
        </div>
      </div>

      <p className="max-w-md text-gray-300">{featuredMovie.overview}</p>

      <button
        onClick={() => navigate("/movies")}
        className="flex items-center gap-1 px-6 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer"
      >
        Explore Movies
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
};

export default HeroSection;
