import React from "react";
import MovieCard from "../components/MovieCard";
import BlurCircle from "../components/BlurCircle";
import { useAppContext } from "../context/AppContext";

const Movies = () => {
  const { shows, searchTerm, favoriteMovies } = useAppContext();

  // Filter logic
  const filteredShows = shows.filter((item) => {
    const movie = item?.movie || item;
    if (!movie) return false;
    if (!searchTerm) return true;

    const query = searchTerm.toLowerCase();

    const titleMatch = movie.title?.toLowerCase().includes(query);

    const genreMatch = movie.genres?.some((g) =>
      g.name?.toLowerCase().includes(query),
    );

    const castMatch = movie.casts?.some((c) =>
      c.name?.toLowerCase().includes(query),
    );

    return titleMatch || genreMatch || castMatch;
  });

  // Recommendation logic
  const getRecommendedMovies = () => {
    if (!favoriteMovies || favoriteMovies.length === 0) return [];

    return shows
      .map((item) => {
        const movie = item?.movie || item;
        if (!movie) return null;

        let score = 0;

        favoriteMovies.forEach((fav) => {
          // 🎬 Genre match
          const favGenres = fav.genres || [];
          const movieGenres = movie.genres || [];

          favGenres.forEach((fg) => {
            if (movieGenres.some((mg) => mg.name === fg.name)) {
              score += 2;
            }
          });

          // Cast match (higher weight)
          const favCasts = fav.casts || [];
          const movieCasts = movie.casts || [];

          favCasts.forEach((fc) => {
            if (movieCasts.some((mc) => mc.name === fc.name)) {
              score += 3;
            }
          });
        });

        return { ...movie, score };
      })
      .filter(
        (m) => m && m.score > 0 && !favoriteMovies.some((f) => f._id === m._id),
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  };

  const recommendedMovies = getRecommendedMovies();

  return shows.length > 0 ? (
    <div className="relative my-40 mb-60 px-6 md:px-16 lg:px-40 xl:px-44 overflow-hidden min-h-[80vh]">
      <BlurCircle top="150px" left="0px" />
      <BlurCircle bottom="50px" right="50px" />

      {/* Recommended Section */}
      {recommendedMovies.length > 0 && (
        <>
          <h1 className="text-lg font-medium my-6">Recommended For You </h1>

          <div className="flex flex-wrap max-sm:justify-center gap-8 mb-10">
            {recommendedMovies.map((movie) => (
              <MovieCard movie={movie} key={movie._id} />
            ))}
          </div>
        </>
      )}

      {/* Search / Now Showing */}
      <h1 className="text-lg font-medium my-4">
        {searchTerm ? `Search Results for "${searchTerm}"` : "Now Showing"}
      </h1>

      {filteredShows.length > 0 ? (
        <div className="flex flex-wrap max-sm:justify-center gap-8">
          {filteredShows.map((movie) => (
            <MovieCard movie={movie} key={movie._id} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center mt-20">
          <h1 className="text-2xl font-semibold text-center">
            No movies found 🎭
          </h1>
          <p className="text-gray-400 mt-2 text-sm">
            Try searching by title, genre, or cast.
          </p>
        </div>
      )}
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-screen">
      <h1 className="text-3xl font-bold text-center">No Movies Available</h1>
    </div>
  );
};

export default Movies;
