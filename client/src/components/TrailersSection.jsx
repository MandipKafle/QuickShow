import React, { useState, useEffect } from "react";
import ReactPlayer from "react-player";
import BlurCircle from "./BlurCircle";
import { PlayCircleIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useLocation } from "react-router-dom";

const TrailersSection = () => {
  const { shows, image_base_url } = useAppContext();

  const [trailers, setTrailers] = useState([]);
  const [currentTrailer, setCurrentTrailer] = useState(null);

  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const trailerMovieId = queryParams.get("trailer");

  useEffect(() => {
    const validTrailers = shows
      .filter((movie) => movie.trailerUrl)
      .map((movie) => ({
        id: movie._id,
        image: image_base_url + movie.backdrop_path,
        videoUrl: movie.trailerUrl,
      }));

    setTrailers(validTrailers);

    // 🎯 If user came from MovieDetails
    if (trailerMovieId) {
      const selected = validTrailers.find((t) => t.id === trailerMovieId);

      if (selected) {
        setCurrentTrailer(selected);

        // 🔽 scroll to section
        setTimeout(() => {
          document
            .getElementById("trailers-section")
            ?.scrollIntoView({ behavior: "smooth" });
        }, 300);
      }
    } else {
      setCurrentTrailer(validTrailers[0]);
    }
  }, [shows, trailerMovieId]);

  return (
    <div
      className="px-6 md:px-16 lg:px-24 xl:px-44 py-20 overflow-hidden"
      id="trailers-section"
    >
      <p className="text-gray-300 font-medium text-lg">Trailers</p>

      <div className="relative mt-6">
        <BlurCircle top="-100px" right="-100px" />

        {currentTrailer?.videoUrl && (
          <ReactPlayer
            src={currentTrailer.videoUrl}
            controls
            width="960px"
            height="540px"
            className="mx-auto max-w-full"
          />
        )}
      </div>

      <div className="grid grid-cols-4 gap-4 mt-8 max-w-3xl mx-auto">
        {trailers.map((trailer, index) => (
          <div
            key={index}
            onClick={() => setCurrentTrailer(trailer)}
            className="relative cursor-pointer hover:-translate-y-1 transition"
          >
            <img
              src={trailer.image}
              className="rounded-lg brightness-75"
              alt="trailer"
            />
            <PlayCircleIcon className="absolute top-1/2 left-1/2 w-8 h-8 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrailersSection;
