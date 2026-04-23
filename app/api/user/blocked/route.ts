import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get("uid");

    if (!uid) {
      return NextResponse.json({ error: "UID is required" }, { status: 400 });
    }

    await connectToDatabase();

    const currentUser = await User.findOne({ firebaseUid: uid }).populate("blockedUsers", "name photos gender firebaseUid");

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ blocked: currentUser.blockedUsers });
  } catch (error: any) {
    console.error("Error fetching blocked users:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
