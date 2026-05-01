"use client";

import { motion, type PanInfo } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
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
}: SwipeCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [photoInteractionActive, setPhotoInteractionActive] = useState(false);
  const [showFullBio, setShowFullBio] = useState(false);
  const profileId = profile._id;

  const photos = profile.photos?.length ? profile.photos : [
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
  ];
  const photoCount = photos.length;

  const displayInterests = (profile.interests || [])
    .filter((interest) => INTEREST_OPTIONS.includes(interest as (typeof INTEREST_OPTIONS)[number]))
    .slice(0, 5);
  const aiMatchScore = useMemo(() => {
    const seed = profileId.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
    return 80 + (seed % 19);
  }, [profileId]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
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
    setPhotoInteractionActive(true);
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotoInteractionActive(true);
    setCurrentPhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handlePhotoInteractionStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    setPhotoInteractionActive(true);
  };

  useEffect(() => {
    // Auto-play until the user manually interacts with the photo stack.
    if (photoCount <= 1 || dragActive || photoInteractionActive) return;

    const intervalId = window.setInterval(() => {
      setCurrentPhotoIndex((prev) => (prev + 1) % photoCount);
    }, 3200);

    return () => window.clearInterval(intervalId);
  }, [photoCount, dragActive, photoInteractionActive, profileId]);

  return (
    <motion.div
      ref={cardRef}
      drag="x"
      dragListener={!photoInteractionActive}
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
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 480px"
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
              onPointerDown={handlePhotoInteractionStart}
              className="absolute left-0 top-0 bottom-0 w-1/3 z-20 hover:bg-black/20 transition-colors"
              aria-label="Previous photo"
            />
            <button
              onClick={nextPhoto}
              onPointerDown={handlePhotoInteractionStart}
              className="absolute right-0 top-0 bottom-0 w-1/3 z-20 hover:bg-black/20 transition-colors"
              aria-label="Next photo"
            />
            <button
              onClick={prevPhoto}
              onPointerDown={handlePhotoInteractionStart}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-30 h-10 w-10 rounded-full bg-black/45 text-white text-xl leading-none backdrop-blur-sm border border-white/20 hover:bg-black/65 transition-colors"
              aria-label="Previous photo button"
            >
              ‹
            </button>
            <button
              onClick={nextPhoto}
              onPointerDown={handlePhotoInteractionStart}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-30 h-10 w-10 rounded-full bg-black/45 text-white text-xl leading-none backdrop-blur-sm border border-white/20 hover:bg-black/65 transition-colors"
              aria-label="Next photo button"
            >
              ›
            </button>
          </>
        )}

        {/* Info Section */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-5 sm:p-8 lg:p-12 z-5">
          <div className="mb-2 sm:mb-3 w-fit px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-secondary bg-secondary/20 backdrop-blur-md shadow-[0_0_15px_rgba(108,99,255,0.4)] text-[9px] sm:text-xs font-bold text-white flex items-center gap-1">
            ✨ {aiMatchScore}% AI Match
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-6xl font-bold text-white mb-2 sm:mb-3 tracking-tight">
            {profile.name}{" "}
            <span className="font-light text-white/40 text-2xl sm:text-3xl lg:text-5xl">{profile.age}</span>
          </h1>
          <p 
            onClick={(e) => {
              e.stopPropagation();
              setShowFullBio(!showFullBio);
            }}
            className={`text-white/70 text-xs sm:text-sm lg:text-lg mb-4 sm:mb-6 leading-relaxed font-medium cursor-pointer hover:text-white transition-colors ${showFullBio ? "" : "line-clamp-2"}`}
          >
            {profile.bio || "Searching for a spark..."}
          </p>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {(displayInterests.length > 0 ? displayInterests : INTEREST_OPTIONS.slice(0, 5)).map((tag: string) => (
              <span
                key={tag}
                className="bg-white/10 border border-white/20 backdrop-blur-xl px-2 sm:px-3 lg:px-4 py-0.5 sm:py-1 lg:py-1.5 rounded-full text-[8px] sm:text-xs lg:text-xs font-semibold text-white/90 hover:bg-white/15 transition-colors"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Badges */}
        <div className="absolute top-4 sm:top-6 right-4 sm:right-6 z-20 flex gap-3">
          {photos.length > 1 && (
            <div className="bg-black/40 backdrop-blur-md px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-xs font-semibold text-white">
              {currentPhotoIndex + 1}/{photos.length}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
