const currency = import.meta.env.VITE_CURRENCY || "Rs.";

export const formatCurrency = (amount) => {
  const numericAmount = Number(amount) || 0;
  return `${currency} ${numericAmount.toLocaleString("en-NP")}`;
};

export default formatCurrency;
