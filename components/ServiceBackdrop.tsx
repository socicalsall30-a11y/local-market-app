"use client";

import { useEffect, useState } from "react";

const services = [
  "teacher", "carpenter", "delivery-boy", "chicken", "mutton", "fresh-machli", "fees-payment", "journal-store", "cafe-tea", "bike-car-mechanic", "fast-food", "pani-puri", "general-store", "sabji-wala", "clothing-shop", "home-tuition", "cleaner-maid", "plumber", "laundryman", "fruit-shop", "bike-car-ride",
];

export default function ServiceBackdrop() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % services.length), 3500);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="lm-service-backdrop" aria-hidden="true">
      {services.map((service, index) => (
        <img
          key={service}
          src={`/services/${service}.svg`}
          alt=""
          className={`lm-service-slide ${index === active ? "lm-service-slide-active" : ""}`}
        />
      ))}
      <div className="lm-service-backdrop-wash" />
    </div>
  );
}
