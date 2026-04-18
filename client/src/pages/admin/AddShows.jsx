import React, { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { CheckIcon, DeleteIcon, StarIcon } from "lucide-react";
import { kConverter } from "../../lib/kConverter";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const AddShows = () => {
  const {
    axios,
    fetchShows,
    getAuthHeaders,
    image_base_url,
    isAdmin,
  } = useAppContext();
  const currency = import.meta.env.VITE_CURRENCY || "Rs.";

  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [dateTimeSelection, setDateTimeSelection] = useState({});
  const [dateTimeInput, setDateTimeInput] = useState("");
  const [showPrice, setshowPrice] = useState("");
  const [addingShow, setAddingShow] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [videoFileName, setVideoFileName] = useState("");

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Unable to read selected video"));
      reader.readAsDataURL(file);
    });

  const fetchNowPlayingMovies = async () => {
    try {
      const { data } = await axios.get("/api/show/now-playing", {
        headers: await getAuthHeaders(),
      });
      if (data.success) {
        setNowPlayingMovies(data.movies);
      } else {
        toast.error(data.message || "Unable to load now playing movies");
      }
    } catch (error) {
      const message =
        error?.response?.data?.message || error.message || "Error fetching movies";
      toast.error(message);
      console.error("Error fetching movies", error);
    }
  };

  const handleDateTimeAdd = () => {
    if (!dateTimeInput) return;
    const [date, time] = dateTimeInput.split("T");
    if (!date || !time) return;

    setDateTimeSelection((prev) => {
      const times = prev[date] || [];
      if (!times.includes(time)) {
        return { ...prev, [date]: [...times, time] };
      }
      return prev;
    });
  };

  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time);
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [date]: filteredTimes,
      };
    });
  };

  const handleSubmit = async () => {
    if (!selectedMovie || Object.keys(dateTimeSelection).length === 0 || !showPrice) {
      toast("Missing required fields");
      return;
    }

    try {
      setAddingShow(true);
      const showsInput = Object.entries(dateTimeSelection).map(
        ([date, time]) => ({
          date,
          time,
        }),
      );

      const uploadedVideo = videoFile
        ? {
            fileName: videoFile.name,
            dataUrl: await readFileAsDataUrl(videoFile),
          }
        : null;

      const payload = {
        movieId: selectedMovie,
        showsInput,
        showPrice: Number(showPrice),
        videoUrl: videoUrl.trim(),
        uploadedVideo,
      };

      const { data } = await axios.post("/api/show/add", payload, {
        headers: await getAuthHeaders(),
      });

      if (data.success) {
        toast.success(data.message);
        await fetchShows();
        setSelectedMovie(null);
        setDateTimeSelection({});
        setDateTimeInput("");
        setshowPrice("");
        setVideoUrl("");
        setVideoFile(null);
        setVideoFileName("");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error.message ||
        "An error occurred while adding the show";
      console.error("Submission error:", error);
      toast.error(message);
    }
    finally {
      setAddingShow(false);
    }
  };

  const handleVideoSelection = (event) => {
    const file = event.target.files?.[0];
    setVideoFile(file || null);
    setVideoFileName(file?.name || "");
  };

  useEffect(() => {
    if (isAdmin) {
      fetchNowPlayingMovies();
    }
  }, [isAdmin]);

  return nowPlayingMovies.length > 0 ? (
    <>
      <Title text1="Add" text2="Shows" />
      <p className="mt-10 text-lg font-medium">Now Playing Movies</p>
      <div className="overflow-x-auto pb-4">
        <div className="group flex flex-wrap gap-4 mt-4 w-max">
          {nowPlayingMovies.map((movies) => (
            <div
              key={movies.id}
              className={`relative max-w-40 cursor-pointer group-hover:not-hover:opacity-40 hover:-translate-y-1 transition duration-300`}
              onClick={() => setSelectedMovie(movies.id)}
            >
              <div className="relative rounded-lg overflow-hidden">
                <img
                  src={image_base_url + movies.poster_path}
                  alt=""
                  className="w-full object-cover brightness-90"
                />
                <div className="text-sm flex items-center justify-between p-2 bg-black/70 w-full absolute bottom-0 left-0">
                  <p className="flex items-center gap-1 text-gray-400">
                    <StarIcon className="w-4 h-4 text-primary fill-primary" />
                    {movies.vote_average.toFixed(1)}
                  </p>
                  <p className="text-gray-300">
                    {kConverter(movies.vote_count)}Votes
                  </p>
                </div>
              </div>
              {selectedMovie === movies.id && (
                <div className="absolute top-2 right-2 flex items-center justify-center bg-primary h-6 w-6 rounded">
                  <CheckIcon className="w-4 h-4 text-white" strokeWidth={2.5} />
                </div>
              )}
              <p className="font-medium truncate">{movies.title}</p>
              <p className="text-gray-400 text-sm">{movies.release_date}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Show Price Input */}
      <div className="mt-8">
        <label className="mb-2 block text-sm font-medium">
          Show Price (NPR)
        </label>
        <div className="inline-flex items-center gap-2 border border-gray-600 px-3 py-2 rounded-md">
          <p className="text-gray-400 text-sm">{currency}</p>
          <input
            type="number"
            min={0}
            value={showPrice}
            onChange={(e) => setshowPrice(e.target.value)}
            placeholder="Enter price in rupees"
            className="outline-none"
          />
        </div>
      </div>

      {/* Date and time selection */}
      <div className="mt-6">
        <label className="block text-sm font-medium mb-2">
          Select Date & Time
        </label>
        <div className="inline-flex gap-5 border border-gray-600 p-1 pl-3 rounded-lg">
          <input
            type="datetime-local"
            value={dateTimeInput}
            onChange={(e) => setDateTimeInput(e.target.value)}
            className="outline-none rounded-md"
          />
          <button
            onClick={handleDateTimeAdd}
            className="bg-primary/80 text-white px-3 py-2 text-sm rounded-lg hover:bg-primary cursor-pointer"
          >
            Add Time
          </button>
        </div>
      </div>

      <div className="mt-8 max-w-2xl">
        <label className="mb-2 block text-sm font-medium">
          Movie Video URL
        </label>
        <input
          type="url"
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
          placeholder="Paste a YouTube or hosted movie URL"
          className="w-full rounded-md border border-gray-600 bg-transparent px-3 py-2 outline-none"
        />
        <p className="mt-2 text-xs text-gray-400">
          Use this for YouTube or another hosted player link.
        </p>
      </div>

      <div className="mt-6 max-w-2xl">
        <label className="mb-2 block text-sm font-medium">
          Upload Local Movie File
        </label>
        <input
          type="file"
          accept="video/*"
          onChange={handleVideoSelection}
          className="block w-full cursor-pointer rounded-md border border-dashed border-gray-600 bg-transparent px-3 py-2 text-sm"
        />
        <p className="mt-2 text-xs text-gray-400">
          Uploaded file takes priority over the URL field. Current pick: {videoFileName || "none"}
        </p>
      </div>

      {/* Display Selected Time */}
      {Object.keys(dateTimeSelection).length > 0 && (
        <div className="mt-6">
          <h2 className=" mb-2"> Selected Date-Time</h2>
          <ul className="space-y-3">
            {Object.entries(dateTimeSelection).map(([date, times]) => (
              <li key={date}>
                <div className="font-medium">{date}</div>
                <div className="flex flex-wrap gap-2 mt-1 text-sm">
                  {times.map((time) => (
                    <div
                      key={time}
                      className="border border-primary px-2 py-1 flex items-center rounded"
                    >
                      <span>{time}</span>
                      <DeleteIcon
                        onClick={() => handleRemoveTime(date, time)}
                        width={15}
                        className="ml-2 text-red-500 hover:text-red-700 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={addingShow}
        className="bg-primary text-white px-8 py-2 mt-6 rounded hover:bg-primary/90 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
      >
        {addingShow ? "Adding..." : "Add Show"}
      </button>
    </>
  ) : (
    <Loading />
  );
};

export default AddShows;
