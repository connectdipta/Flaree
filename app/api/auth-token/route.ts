import { NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
// Re-touch for routing manifest refresh


import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import { signToken } from "@/lib/jwt";

// POST: Exchange Firebase UID for a JWT
export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const { firebaseUid, email } = await req.json();

    if (!firebaseUid && !email) {
      return NextResponse.json({ error: "firebaseUid or email is required" }, { status: 400 });
    }

    let user = firebaseUid ? await User.findOne({ firebaseUid }) : null;

    if (!user && email) {
      user = await User.findOne({ email: String(email).toLowerCase() });
      
      // Auto-link account if found by email but UID is different
      if (user && firebaseUid && user.firebaseUid !== firebaseUid) {
        user.firebaseUid = firebaseUid;
        await user.save();
        console.log(`Auto-linked existing account ${user.email} with new UID ${firebaseUid}`);
      }
    }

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
