import mongoose, { Schema, Document, Model } from "mongoose";
import { MAX_PROFILE_PHOTOS, MIN_REQUIRED_INTERESTS } from "../lib/interests";

export interface IUser extends Document {
  firebaseUid: string;
  email: string;
  passwordHash?: string;
  name?: string;
  age?: number;
  gender?: string;
  interestedGender?: string;
  orientation?: string;
  bio?: string;
  photos: string[];
  interests: string[];
  job?: string;
  education?: string;
  city?: string;
  hometown?: string;
  languages?: string[];
  relationshipGoal?: string;
  location?: {
    type: "Point";
    coordinates: number[]; // [longitude, latitude]
  };
  likedProfiles: mongoose.Types.ObjectId[];
  dislikedProfiles: mongoose.Types.ObjectId[];
  matches: mongoose.Types.ObjectId[];
  blockedUsers: mongoose.Types.ObjectId[];
  lastActive: Date;
  role: "user" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema<IUser> = new Schema(
  {
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
      passwordHash: { type: String, trim: true },
    name: { type: String, trim: true },
    age: { type: Number, min: 18 },
    gender: { type: String, enum: ["Male", "Female", "Non-binary", "Other"] },
    interestedGender: {
      type: String,
      enum: ["Male", "Female", "Non-binary", "Other", "Everyone"],
      default: "Everyone",
    },
    orientation: { type: String },
    bio: { type: String, maxLength: 500 },
    photos: {
      type: [String], // Array of ImgBB URLs
      default: [],
      validate: {
        validator: (arr: string[]) => arr.length <= MAX_PROFILE_PHOTOS,
        message: `You can upload up to ${MAX_PROFILE_PHOTOS} photos only.`,
      },
    },
    interests: {
      type: [String],
      default: [],
      validate: {
        validator: (arr: string[]) => arr.length >= MIN_REQUIRED_INTERESTS,
        message: `Please choose at least ${MIN_REQUIRED_INTERESTS} interests.`,
      },
    },
    job: { type: String, trim: true },
    education: { type: String, trim: true },
    city: { type: String, trim: true },
    hometown: { type: String, trim: true },
    languages: { type: [String], default: [] },
    relationshipGoal: { 
      type: String, 
      enum: ["Long-term partner", "Long-term, open to short", "Short-term, open to long", "Short-term fun", "New friends", "Still figuring it out"],
      default: "Still figuring it out"
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
    likedProfiles: [{ type: Schema.Types.ObjectId, ref: "User" }],
    dislikedProfiles: [{ type: Schema.Types.ObjectId, ref: "User" }],
    matches: [{ type: Schema.Types.ObjectId, ref: "User" }], // Reference to other users, or a separate Match collection
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    lastActive: { type: Date, default: Date.now },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

// Create a geospatial index for location-based finding (e.g., "Find users within 10 miles")
UserSchema.index({ location: "2dsphere" });

// Prevent model overwrite upon hot-reloading in Next.js
export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
