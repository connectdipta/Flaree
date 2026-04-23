import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import mongoose from "mongoose";

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { currentUid, targetUid, targetObjectId, action } = body;

    if (!currentUid || (!targetUid && !targetObjectId) || !action) {
      return NextResponse.json(
        { error: "currentUid, targetUid (or targetObjectId), and action are required" },
        { status: 400 }
      );
    }

    if (!["like", "dislike", "superlike", "block", "unblock"].includes(action)) {
      return NextResponse.json(
        { error: "Invalid action. Must be 'like', 'dislike', 'superlike', 'block', or 'unblock'" },
        { status: 400 }
      );
    }

    // Get current user
    const currentUser = await User.findOne({ firebaseUid: currentUid });
    let targetUser;
    
    if (body.targetObjectId) {
      targetUser = await User.findById(body.targetObjectId);
    } else {
      targetUser = await User.findOne({ firebaseUid: targetUid });
    }

    if (!currentUser || !targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const resolvedTargetId = targetUser._id as mongoose.Types.ObjectId;

    if (action === "like" || action === "superlike") {
      // Add to likedProfiles if not already there
      if (!currentUser.likedProfiles.includes(resolvedTargetId)) {
        currentUser.likedProfiles.push(resolvedTargetId);
        await currentUser.save();
      }

      // Check if target already liked current user (mutual like = match)
      if (targetUser.likedProfiles.includes(currentUser._id as mongoose.Types.ObjectId)) {
        // Create match
        if (!currentUser.matches.includes(resolvedTargetId)) {
          currentUser.matches.push(resolvedTargetId);
        }
        if (!targetUser.matches.includes(currentUser._id as mongoose.Types.ObjectId)) {
          targetUser.matches.push(currentUser._id as mongoose.Types.ObjectId);
        }
        await currentUser.save();
        await targetUser.save();

        return NextResponse.json({
          message: "It's a match!",
          isMatch: true,
          action,
        });
      }

      return NextResponse.json({
        message: "Profile liked",
        isMatch: false,
        action,
      });
    } else if (action === "dislike") {
      // Add to dislikedProfiles if not already there
      if (!currentUser.dislikedProfiles.includes(resolvedTargetId)) {
        currentUser.dislikedProfiles.push(resolvedTargetId);
        await currentUser.save();
      }

      return NextResponse.json({
        message: "Profile disliked",
        isMatch: false,
        action,
      });
    } else if (action === "block") {
      if (!currentUser.blockedUsers) currentUser.blockedUsers = [];
      
      if (!currentUser.blockedUsers.includes(resolvedTargetId)) {
        currentUser.blockedUsers.push(resolvedTargetId);
      }

      // If they were matched, remove the match
      currentUser.matches = currentUser.matches.filter(m => String(m) !== String(resolvedTargetId));
      targetUser.matches = targetUser.matches.filter(m => String(m) !== String(currentUser._id));

      await currentUser.save();
      await targetUser.save();

      return NextResponse.json({
        message: "User blocked",
        isMatch: false,
        action,
      });
    } else if (action === "unblock") {
      if (currentUser.blockedUsers) {
        currentUser.blockedUsers = currentUser.blockedUsers.filter(id => String(id) !== String(resolvedTargetId));
        
        // Restore match if mutual interest exists
        const targetLikesMe = targetUser.likedProfiles.some(id => String(id) === String(currentUser._id));
        const ILikeTarget = currentUser.likedProfiles.some(id => String(id) === String(resolvedTargetId));

        if (targetLikesMe && ILikeTarget) {
          if (!currentUser.matches.some(id => String(id) === String(resolvedTargetId))) {
            currentUser.matches.push(resolvedTargetId);
          }
          if (!targetUser.matches.some(id => String(id) === String(currentUser._id))) {
            targetUser.matches.push(currentUser._id);
          }
        }

        await currentUser.save();
        await targetUser.save();
      }
      return NextResponse.json({
        message: "User unblocked",
        isMatch: false,
        action,
      });
    }
  } catch (error: any) {
    console.error("Error in like/dislike action:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
