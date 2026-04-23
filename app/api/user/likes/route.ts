import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get("uid");

    if (!uid) {
      return NextResponse.json({ error: "uid is required" }, { status: 400 });
    }

    const currentUser = await User.findOne({ firebaseUid: uid });
    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Find users who have liked this user (their likedProfiles contains currentUser._id)
    // AND who are NOT already liked, disliked, or blocked by the current user
    const swipedIds = [
        currentUser._id,
        ...(currentUser.likedProfiles || []),
        ...(currentUser.dislikedProfiles || []),
        ...(currentUser.blockedUsers || [])
    ];

    const admirers = await User.find({
      _id: { $nin: swipedIds },
      likedProfiles: currentUser._id
    }).select("name age gender bio photos interests job education city hometown relationshipGoal");

    return NextResponse.json({ admirers });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
