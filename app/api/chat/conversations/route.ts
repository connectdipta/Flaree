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

    const currentUser = await User.findOne({ firebaseUid: uid }).populate("matches", "name photos lastActive");

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const conversations = await Promise.all(
      currentUser.matches.map(async (matchUser: any) => {
        const lastMessage = await Message.findOne({
          $or: [
            { sender: currentUser._id, receiver: matchUser._id },
            { sender: matchUser._id, receiver: currentUser._id },
          ],
        })
          .sort({ createdAt: -1 })
          .lean();

        const unreadCount = await Message.countDocuments({
          sender: matchUser._id,
          receiver: currentUser._id,
          read: false,
        });

        return {
          _id: String(matchUser._id),
          name: matchUser.name,
          photos: matchUser.photos || [],
          lastMessage: lastMessage
            ? lastMessage.imageUrl && !lastMessage.text
              ? "🖼️ Photo"
              : lastMessage.text
            : "",
          lastMessageTime: lastMessage?.createdAt || null,
          unreadCount,
          lastMessageRead: lastMessage ? lastMessage.read : true,
          lastMessageByMe: lastMessage ? String(lastMessage.sender) === String(currentUser._id) : false,
          lastActive: matchUser.lastActive || matchUser.updatedAt || null,
        };
      })
    );

    conversations.sort((a, b) => {
      const aTime = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
      const bTime = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
      return bTime - aTime;
    });

    return NextResponse.json({ conversations });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
