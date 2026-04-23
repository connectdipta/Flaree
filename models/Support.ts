import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISupport extends Document {
  user: mongoose.Types.ObjectId;
  message: string;
  status: "pending" | "replied" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

const SupportSchema: Schema<ISupport> = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, maxLength: 2000 },
    status: {
      type: String,
      enum: ["pending", "replied", "closed"],
      default: "pending"
    }
  },
  {
    timestamps: true
  }
);

export const Support: Model<ISupport> =
  mongoose.models.Support || mongoose.model<ISupport>("Support", SupportSchema);
