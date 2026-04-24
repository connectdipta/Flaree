import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";
import { signToken } from "../../../../lib/jwt";

// POST: Exchange Firebase UID for a JWT
export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const { firebaseUid, email } = await req.json();

    if (!firebaseUid) {
      return NextResponse.json({ error: "firebaseUid is required" }, { status: 400 });
    }

    const user = await User.findOne({ firebaseUid });
    if (!user) {
      return NextResponse.json({
        token: null,
        user: null,
        needsProfile: true,
      });
    }

    const token = signToken({
      uid: user.firebaseUid,
      email: user.email,
      role: user.role || "user",
    });

    return NextResponse.json({ token, user });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
