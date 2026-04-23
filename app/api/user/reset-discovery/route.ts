import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";
import { authenticateRequest } from "../../../../lib/jwt";

export async function POST(req: Request) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { uid } = await req.json();

    if (!uid) {
      return NextResponse.json({ error: "uid is required" }, { status: 400 });
    }

    // Only allow admins to reset other users' discovery
    if (auth.uid !== uid && auth.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: You can only reset your own discovery queue" }, { status: 403 });
    }

    const user = await User.findOneAndUpdate(
      { firebaseUid: uid },
      { 
        $set: { 
          likedProfiles: [], 
          dislikedProfiles: [] 
        } 
      },
      { new: true }
    );

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Discovery history reset successfully" });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
