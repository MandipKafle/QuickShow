import axios from "axios";
import fs from "fs";
import path from "path";
import Movie from "../models/movie.js";
import Show from "../models/show.js";

const localVideoRoot = path.join(process.cwd(), "uploads", "videos");

const saveUploadedVideo = async (movieId, uploadedVideo) => {
  if (!uploadedVideo?.dataUrl) return "";

  const matches = uploadedVideo.dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!matches) {
    throw new Error("Invalid uploaded video format");
  }

  await fs.promises.mkdir(localVideoRoot, { recursive: true });

  const originalExtension = path.extname(uploadedVideo.fileName || "").toLowerCase();
  const safeExtension = originalExtension || ".mp4";
  const fileName = `${movieId}-${Date.now()}${safeExtension}`;
  const absolutePath = path.join(localVideoRoot, fileName);

  await fs.promises.writeFile(absolutePath, Buffer.from(matches[2], "base64"));

  return `/uploads/videos/${fileName}`;
};

const removeLocalVideoIfNeeded = async (videoUrl) => {
  if (!videoUrl || /^https?:\/\//i.test(videoUrl)) return;

  const absolutePath = path.resolve(process.cwd(), videoUrl.replace(/^[/\\]+/, ""));
  const normalizedRoot = path.resolve(localVideoRoot);

  if (!absolutePath.startsWith(normalizedRoot)) return;

  try {
    await fs.promises.unlink(absolutePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Unable to remove previous local video", error.message);
    }
  }
};

//API to get now playing movies from TMDB API
export const getNowPlayingMovies = async (req, res) => {
  try {
    const { data } = await axios.get(
      "https://api.themoviedb.org/3/movie/now_playing",
      {
        headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` },
        params: {
          region: "NP", // Nepal theaters
          language: "en-US",
          page: 1,
        },
      },
    );
    const movies = data.results;
    res.json({ success: true, movies: movies });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//API to add a new show to the database
export const addShow = async (req, res) => {
  try {
    const { movieId, showsInput, showPrice, videoUrl, uploadedVideo } = req.body;
    const trimmedVideoUrl = videoUrl?.trim?.() || "";

    let movie = await Movie.findById(movieId);

    if (!movie) {
      //Fetch movie details and credits from TMDB API
      const [movieDetailsResponse, movieCreditResponse] = await Promise.all([
        axios.get(`https://api.themoviedb.org/3/movie/${movieId}`, {
          headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` },
          params: {
            region: "NP", // Nepal theaters
            language: "en-US",
            page: 1,
          },
        }),
        axios.get(`https://api.themoviedb.org/3/movie/${movieId}/credits`, {
          headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` },
          params: {
            region: "NP", // Nepal theaters
            language: "en-US",
            page: 1,
          },
        }),
      ]);

      const movieApiData = movieDetailsResponse.data;
      const movieCreditsData = movieCreditResponse.data;

      const movieDetails = {
        _id: movieId,
        title: movieApiData.title,
        overview: movieApiData.overview,
        poster_path: movieApiData.poster_path,
        backdrop_path:
          movieApiData.backdrop_path ?? movieApiData.poster_path ?? "",
        genres: movieApiData.genres,
        casts: movieCreditsData.cast,
        release_date: movieApiData.release_date,
        original_language: movieApiData.original_language,
        tagline: movieApiData.tagline || "",
        vote_average: movieApiData.vote_average,
        runtime: movieApiData.runtime,
        videoUrl: "",
      };

      //Add movie to the database
      movie = await Movie.create(movieDetails);
    }

    let nextVideoUrl = movie.videoUrl || "";

    if (uploadedVideo?.dataUrl) {
      const uploadedVideoPath = await saveUploadedVideo(movieId, uploadedVideo);
      if (nextVideoUrl && nextVideoUrl !== uploadedVideoPath) {
        await removeLocalVideoIfNeeded(nextVideoUrl);
      }
      nextVideoUrl = uploadedVideoPath;
    } else if (trimmedVideoUrl) {
      if (nextVideoUrl && nextVideoUrl !== trimmedVideoUrl) {
        await removeLocalVideoIfNeeded(nextVideoUrl);
      }
      nextVideoUrl = trimmedVideoUrl;
    }

    if (nextVideoUrl !== (movie.videoUrl || "")) {
      movie.videoUrl = nextVideoUrl;
      await movie.save();
    }

    const showsToCreate = [];
    showsInput.forEach((show) => {
      const showDate = show.date;
      show.time.forEach((time) => {
        const dateTimeString = `${showDate}T${time}`;
        showsToCreate.push({
          movie: movieId,
          showDateTime: new Date(dateTimeString),
          showPrice,
          occupiedSeats: {},
        });
      });
    });

    if (showsToCreate.length > 0) {
      await Show.insertMany(showsToCreate);
    }

    res.json({ success: true, message: "Show added successfully" });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//API to get all shows from the database
export const getShows = async (req, res) => {
  try {
    const shows = await Show.find({ showDateTime: { $gte: new Date() } })
      .populate("movie")
      .sort({ showDateTime: 1 });

    const uniqueMoviesMap = new Map();

    for (let show of shows) {
      const movie = show.movie;

      if (!uniqueMoviesMap.has(movie._id.toString())) {
        try {
          // 🎬 Fetch trailer from TMDB
          const { data } = await axios.get(
            `https://api.themoviedb.org/3/movie/${movie._id}/videos`,
            {
              headers: {
                Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
              },
            },
          );

          const trailer = data.results.find(
            (vid) => vid.type === "Trailer" && vid.site === "YouTube",
          );

          const movieWithTrailer = {
            ...movie.toObject(),
            trailerUrl: trailer
              ? `https://www.youtube.com/watch?v=${trailer.key}`
              : null,
          };

          uniqueMoviesMap.set(movie._id.toString(), movieWithTrailer);
        } catch (err) {
          console.error("Trailer fetch error:", err.message);

          uniqueMoviesMap.set(movie._id.toString(), {
            ...movie.toObject(),
            trailerUrl: null,
          });
        }
      }
    }

    res.json({
      success: true,
      shows: Array.from(uniqueMoviesMap.values()),
    });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//API to get single shows from the database
export const getShow = async (req, res) => {
  try {
    const { movieId } = req.params;

    //get all upcoming shows for the movie
    const shows = await Show.find({
      movie: movieId,
      showDateTime: { $gte: new Date() },
    });
    const movie = await Movie.findById(movieId);
    const dateTime = {};

    shows.forEach((show) => {
      const date = show.showDateTime.toISOString().split("T")[0];
      if (!dateTime[date]) {
        dateTime[date] = [];
      }
      dateTime[date].push({
        time: show.showDateTime,
        showId: show._id,
        showPrice: show.showPrice,
      });
    });
    res.json({
      success: true,
      movie,
      dateTime,
      showPrice: shows[0]?.showPrice || 0,
    });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};
