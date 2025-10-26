const isoTimeFormat = (dateTime) => {
  const date = new date(dateTime);
  const localTime = date.toLocaleTimeString("en-US", {
    hour: "2 digit",
    minute: "2 digit",
    hour12: true,
  });
  return localTime;
};
