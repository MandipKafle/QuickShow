import React, { useEffect, useState } from "react";
import { dummyShowsData } from "../../assets/assets";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { dateFormat } from "../../lib/dateFormat";
import formatCurrency from "../../lib/formatCurrency";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const ListShows = () => {
  const { axios, getAuthHeaders, isAuthenticated } = useAppContext();
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);

  const getAllShows = async () => {
    try {
      const { data } = await axios.get("/api/admin/all-shows", {
        headers: await getAuthHeaders(),
      });
      if (data.success) {
        setShows(data.shows || []);
      } else {
        toast.error(data.message || "Unable to load shows");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error loading shows");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      getAllShows();
    }
  }, [isAuthenticated]);

  return !loading ? (
    <>
      <Title text1="List" text2="Shows" />
      <div className="max-w-4xl mt-6 overflow-x-auto">
        <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
          <thead>
            <tr className="bg-primary/20 text-left text-white">
              <th className="p-2 font-medium pl-5"> Movie Name</th>
              <th className="p-2 font-medium"> Show Time</th>
              <th className="p-2 font-medium"> Total Bookings</th>
              <th className="p-2 font-medium"> Earnings</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {shows.map((show, index) => (
              <tr
                key={index}
                className="border-b border-primary/10 bg-primary/5 even:bg-primary/10"
              >
                <td className="p-2 min-w-45 pl-5">{show.movie.title}</td>
                <td className="p-2 ">{dateFormat(show.showDateTime)}</td>
                <td className="p-2 ">{Object.keys(show.occupiedSeats)}</td>
                <td className="p-2 ">
                  {formatCurrency(
                    Object.keys(show.occupiedSeats).length * show.showPrice,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  ) : (
    <Loading />
  );
};

export default ListShows;
