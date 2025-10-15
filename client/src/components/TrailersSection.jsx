import React, { useState } from "react";
import { dummyTrailers } from "../assets/assets";
import ReactPlayer from "react-player";
import BlurCircle from "./BlurCircle";

const TrailersSection = () => {
  const [currentTrailer, setCurrentTrailer] = useState(dummyTrailers[0]);
  console.log(currentTrailer.videoUrl);
  return (
    <div className="px-6 md:px-16 lg:px-24 xl:px-44 py-20 overflow-hidden">
      <p className="text-gray-300 font-medium text-lg max-w-[960px]">
        Trailers
      </p>
      <div className="relative mt-6">
        <BlurCircle top="-100px" right="-100px"></BlurCircle>
        {currentTrailer?.videoUrl && (
          <ReactPlayer
            url={currentTrailer.videoUrl}
            controls
            playing={false}
            className="mx-auto max-w-full "
            width="960px"
            height="540px"
          />
        )}
      </div>
    </div>
  );
};

export default TrailersSection;
