import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    
    // Get current user UID from headers (passed from client)
    const { searchParams } = new URL(req.url);
    const currentUid = searchParams.get("uid");

    if (!currentUid) {
      return NextResponse.json(
        { error: "uid is required" },
        { status: 400 }
      );
    }

    const currentUser = await User.findOne({ firebaseUid: currentUid });
    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Collect IDs to exclude
    const excludedIds = [currentUser._id];
    if (currentUser.likedProfiles) excludedIds.push(...currentUser.likedProfiles);
    if (currentUser.dislikedProfiles) excludedIds.push(...currentUser.dislikedProfiles);
    if (currentUser.blockedUsers) excludedIds.push(...currentUser.blockedUsers);

    const discoverQuery: any = {
      _id: { $nin: excludedIds },
    };

    const interest = currentUser.interestedGender || "Everyone";
    if (interest !== "Everyone") {
      discoverQuery.gender = interest;
    }

    console.log("Discover API - User:", currentUid);
    console.log("Discover API - Excluded IDs:", excludedIds);
    console.log("Discover API - Query:", JSON.stringify(discoverQuery));

    const users = await User.find(discoverQuery).limit(20);
    console.log("Discover API - Users found:", users.length);

    return NextResponse.json({ users });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
