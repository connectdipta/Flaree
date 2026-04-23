"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { INTEREST_OPTIONS } from "../lib/interests";

interface SwipeCardProps {
  profile: {
    _id: string;
    name: string;
    age: number;
    bio?: string;
    photos: string[];
    interests?: string[];
  };
  onSwipe: (direction: "left" | "right" | "up") => void;
  onViewPhotos?: () => void;
}

export default function SwipeCard({
  profile,
  onSwipe,
  onViewPhotos,
}: SwipeCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [showFullBio, setShowFullBio] = useState(false);
  const profileId = profile._id;

  const photos = profile.photos?.length ? profile.photos : [
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
  ];
  const photoCount = photos.length;

  const displayInterests = (profile.interests || [])
    .filter((interest) => INTEREST_OPTIONS.includes(interest as (typeof INTEREST_OPTIONS)[number]))
    .slice(0, 5);

  const handleDragEnd = (
    _: any,
    info: { offset: { x: number }; velocity: { x: number } }
  ) => {
    const swipeThreshold = 50;
    const swipeVelocity = 500;

    const swipeDistance = info.offset.x;
    const swipeVelocityX = info.velocity.x;

    if (
      swipeDistance > swipeThreshold ||
      swipeVelocityX > swipeVelocity
    ) {
      onSwipe("right");
    } else if (
      swipeDistance < -swipeThreshold ||
      swipeVelocityX < -swipeVelocity
    ) {
      onSwipe("left");
    }
    setDragActive(false);
  };

  const nextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  useEffect(() => {
    // Reset carousel when the card/profile changes.
    setCurrentPhotoIndex(0);
  }, [profileId]);

  useEffect(() => {
    // Auto-play images one-by-one for this profile.
    if (photoCount <= 1 || dragActive) return;

    const intervalId = window.setInterval(() => {
      setCurrentPhotoIndex((prev) => (prev + 1) % photoCount);
    }, 1800);

    return () => window.clearInterval(intervalId);
  }, [photoCount, dragActive, profileId]);

  return (
    <motion.div
      ref={cardRef}
      drag="x"
      dragElastic={0.3}
      dragMomentum={false}
      onDragStart={() => setDragActive(true)}
      onDragEnd={handleDragEnd}
      animate={{ scale: dragActive ? 1.02 : 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="absolute w-full h-full cursor-grab active:cursor-grabbing"
    >
      <div className="relative w-full h-full rounded-[48px] overflow-hidden bg-[#1a1a22] border border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.8)] group">
        {/* Image Container */}
        <Image
          src={photos[currentPhotoIndex] || photos[0]}
          alt={profile.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          sizes="(max-width: 768px) 100vw, 480px"
          priority
          unoptimized
        />

        {/* Photo Navigation Indicators */}
        <div className="absolute top-4 left-0 right-0 z-10 flex gap-1 px-4">
          {photos.map((_, idx) => (
            <div
              key={idx}
              className={`flex-1 h-1 rounded-full transition-all ${
                idx === currentPhotoIndex
                  ? "bg-white"
                  : "bg-white/30"
              }`}
            />
          ))}
        </div>

        {/* Photo Navigation Buttons */}
        {photos.length > 1 && (
          <>
            <button
              onClick={prevPhoto}
              className="absolute left-0 top-0 bottom-0 w-1/3 z-20 hover:bg-black/20 transition-colors"
              aria-label="Previous photo"
            />
            <button
              onClick={nextPhoto}
              className="absolute right-0 top-0 bottom-0 w-1/3 z-20 hover:bg-black/20 transition-colors"
              aria-label="Next photo"
            />
            <button
              onClick={prevPhoto}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-30 h-10 w-10 rounded-full bg-black/45 text-white text-xl leading-none backdrop-blur-sm border border-white/20 hover:bg-black/65 transition-colors"
              aria-label="Previous photo button"
            >
              ‹
            </button>
            <button
              onClick={nextPhoto}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-30 h-10 w-10 rounded-full bg-black/45 text-white text-xl leading-none backdrop-blur-sm border border-white/20 hover:bg-black/65 transition-colors"
              aria-label="Next photo button"
            >
              ›
            </button>
          </>
        )}

        {/* Info Section */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-8 sm:p-12 z-5">
          <div className="mb-3 w-fit px-3 py-1 rounded-full border border-secondary bg-secondary/20 backdrop-blur-md shadow-[0_0_15px_rgba(108,99,255,0.4)] text-xs font-bold text-white flex items-center gap-1.5">
            ✨ {Math.floor(Math.random() * (99 - 80) + 80)}% AI Match
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold text-white mb-3 tracking-tight">
            {profile.name}{" "}
            <span className="font-light text-white/40">{profile.age}</span>
          </h1>
          <p 
            onClick={(e) => {
              e.stopPropagation();
              setShowFullBio(!showFullBio);
            }}
            className={`text-white/70 text-base sm:text-lg mb-6 leading-relaxed font-medium cursor-pointer hover:text-white transition-colors ${showFullBio ? "" : "line-clamp-2"}`}
          >
            {profile.bio || "Searching for a spark..."}
          </p>
          <div className="flex flex-wrap gap-2">
            {(displayInterests.length > 0 ? displayInterests : INTEREST_OPTIONS.slice(0, 5)).map((tag: string) => (
              <span
                key={tag}
                className="bg-white/10 border border-white/20 backdrop-blur-xl px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold text-white/90 hover:bg-white/15 transition-colors"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Badges */}
        <div className="absolute top-6 right-6 z-20 flex gap-3">
          {photos.length > 1 && (
            <div className="bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-semibold text-white">
              {currentPhotoIndex + 1}/{photos.length}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
