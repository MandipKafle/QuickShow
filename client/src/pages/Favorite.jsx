import React from "react";
// import { dummyShowsData } from "../assets/assets";
import MovieCard from "../components/MovieCard";
import BlurCircle from "../components/BlurCircle";
import { useAppContext } from "../context/AppContext";

const Favorite = () => {
  const { favoriteMovies, user, openAuthModal } = useAppContext();

  if (!user) {
    return (
      <div className="relative min-h-[70vh] px-6 pt-30 md:px-16 md:pt-40 lg:px-40">
        <BlurCircle top="150px" left="0px" />
        <BlurCircle bottom="50px" right="50px" />
        <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
          <h1 className="text-2xl font-semibold">Sign in to save favorite movies</h1>
          <p className="mt-3 text-sm text-gray-400">
            Clerk login keeps your favorites tied to your account across devices.
          </p>
          <button
            onClick={openAuthModal}
            className="mt-6 rounded-full bg-primary px-6 py-3 font-medium transition hover:bg-primary-dull"
          >
            Open login options
          </button>
        </div>
      </div>
    );
  }

  return favoriteMovies.length > 0 ? (
    <div className="relative my-40 mb-60 px-6 md:px-16 lg:px-40 xl:px-44 overflow-hidden min-h-[80vh]">
      <BlurCircle top="150px" left="0px" />
      <BlurCircle bottom="50px" right="50px" />
      <h1 className="text-lg font-medium my-4">Your Favorite Movies</h1>
      <div className="flex flex-wrap max-sm:justify-center gap-8">
        {favoriteMovies.map((movie) => (
          <MovieCard movie={movie} key={movie._id}></MovieCard>
        ))}
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-3xl font-bold text-center">No Movies Available</h1>
    </div>
  );
};

export default Favorite;
