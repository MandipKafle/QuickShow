import React, { useEffect, useState } from "react";
import formatCurrency from "../lib/formatCurrency";

const paymentMethods = [
  {
    id: "stripe",
    title: "Stripe",
    description: "Pay with international cards using Stripe checkout.",
  },
  {
    id: "esewa",
    title: "eSewa",
    description: "Pay with your eSewa wallet in the official eSewa flow.",
  },
];

const PaymentMethodModal = ({
  isOpen,
  amount,
  loading,
  onClose,
  onConfirm,
}) => {
  const [selectedMethod, setSelectedMethod] = useState("stripe");

  useEffect(() => {
    if (isOpen) {
      setSelectedMethod("stripe");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xl font-semibold">Choose payment method</p>
            <p className="mt-1 text-sm text-gray-400">
              Total amount: {formatCurrency(amount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-sm text-gray-400 transition hover:text-white"
          >
            Close
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {paymentMethods.map((method) => (
            <button
              key={method.id}
              type="button"
              onClick={() => setSelectedMethod(method.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selectedMethod === method.id
                  ? "border-primary bg-primary/10"
                  : "border-white/10 bg-white/5 hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium">{method.title}</p>
                  <p className="mt-1 text-sm text-gray-400">
                    {method.description}
                  </p>
                </div>
                <div
                  className={`h-4 w-4 rounded-full border ${
                    selectedMethod === method.id
                      ? "border-primary bg-primary"
                      : "border-gray-500"
                  }`}
                />
              </div>
            </button>
          ))}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-white/10 px-4 py-2 text-sm transition hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onConfirm(selectedMethod)}
            className="cursor-pointer rounded-full bg-primary px-5 py-2 text-sm font-medium transition hover:bg-primary-dull disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Redirecting..." : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentMethodModal;
