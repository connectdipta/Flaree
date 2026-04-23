import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";
import { Message } from "../../../../models/Message";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get("uid");

    if (!uid) {
      return NextResponse.json({ error: "uid is required" }, { status: 400 });
    }

    const user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const unreadMessages = await Message.find({
      receiver: user._id,
      read: false,
    }).sort({ createdAt: -1 }).limit(1).lean();

    const unreadCount = await Message.countDocuments({
      receiver: user._id,
      read: false,
    });

    return NextResponse.json({ 
      unreadCount, 
      latestSenderId: unreadMessages.length > 0 ? String(unreadMessages[0].sender) : null 
    });
  } catch (error: any) {
    console.error("Unread Notification API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
