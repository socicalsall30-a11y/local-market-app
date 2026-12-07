"use client";

import { useEffect, useState } from "react";

const services = [
  "teacher", "carpenter", "delivery-boy", "chicken", "mutton", "fresh-machli", "fees-payment", "journal-store", "cafe-tea", "bike-car-mechanic", "fast-food", "pani-puri", "general-store", "sabji-wala", "clothing-shop", "home-tuition", "cleaner-maid", "plumber", "laundryman", "fruit-shop", "bike-car-ride",
];

export default function ServiceBackdrop() {
  const [active, setActive] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % services.length), 3500);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  useEffect(() => {
    const image = new Image();
    image.src = `/services/${services[(active + 1) % services.length]}.svg`;
  }, [active]);

  const previous = (active + services.length - 1) % services.length;
  return (
    <div className="lm-service-backdrop" aria-hidden="true">
      {services.map((service, index) => index === active || index === previous ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={service}
          src={`/services/${service}.svg`}
          alt=""
          className={`lm-service-slide ${index === active ? "lm-service-slide-active" : ""}`}
        />
      ) : null)}
      <div className="lm-service-backdrop-wash" />
    </div>
  );
}
