import React, { useState, useEffect } from "react";
import ReactPlayer from "react-player";
import BlurCircle from "./BlurCircle";
import { PlayCircleIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";

const TrailersSection = () => {
  const { shows, image_base_url } = useAppContext();

  const [trailers, setTrailers] = useState([]);
  const [currentTrailer, setCurrentTrailer] = useState(null);

  useEffect(() => {
    const validTrailers = shows
      .filter((movie) => movie.trailerUrl)
      .slice(0, 4)
      .map((movie) => ({
        image: image_base_url + movie.backdrop_path,
        videoUrl: movie.trailerUrl,
      }));

    setTrailers(validTrailers);
    setCurrentTrailer(validTrailers[0]);
  }, [shows]);

  return (
    <div className="px-6 md:px-16 lg:px-24 xl:px-44 py-20 overflow-hidden">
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
