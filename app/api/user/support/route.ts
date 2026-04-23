import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { Support } from "../../../../models/Support";
import { User } from "../../../../models/User";

export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const { uid, message } = await req.json();

    if (!uid || !message) {
      return NextResponse.json({ error: "UID and message are required" }, { status: 400 });
    }

    const user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const ticket = await Support.create({
      user: user._id,
      message
    });

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
