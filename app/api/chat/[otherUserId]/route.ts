import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";
import { Message } from "../../../../models/Message";

async function getUsers(uid: string, otherUserId: string) {
  if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
    return { error: "Invalid user id", status: 400 } as const;
  }

  const currentUser = await User.findOne({ firebaseUid: uid });
  if (!currentUser) {
    return { error: "Current user not found", status: 404 } as const;
  }

  const otherUser = await User.findById(otherUserId);
  if (!otherUser) {
    return { error: "Matched user not found", status: 404 } as const;
  }

  const isMatch = currentUser.matches.some(
    (id: mongoose.Types.ObjectId) => String(id) === String(otherUser._id)
  );

  if (!isMatch) {
    return { error: "You can only chat with matched users", status: 403 } as const;
  }

  return { currentUser, otherUser } as const;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ otherUserId: string }> }
) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const uid = searchParams.get("uid");
    const { otherUserId } = await params;

    if (!uid) {
      return NextResponse.json({ error: "uid is required" }, { status: 400 });
    }

    const userResult = await getUsers(uid, otherUserId);
    if ("error" in userResult) {
      return NextResponse.json({ error: userResult.error }, { status: userResult.status });
    }

    const { currentUser, otherUser } = userResult;

    const messages = await Message.find({
      $or: [
        { sender: currentUser._id, receiver: otherUser._id },
        { sender: otherUser._id, receiver: currentUser._id },
      ],
    })
      .sort({ createdAt: 1 })
      .lean();

    // Mark as read
    await Message.updateMany(
      { sender: otherUser._id, receiver: currentUser._id, read: false },
      { $set: { read: true } }
    );

    return NextResponse.json({
      match: {
        _id: String(otherUser._id),
        name: otherUser.name,
        photos: otherUser.photos || [],
        bio: otherUser.bio,
        interests: otherUser.interests || [],
        age: otherUser.age,
        gender: otherUser.gender,
        job: otherUser.job,
        education: otherUser.education,
        lastActive: otherUser.lastActive || otherUser.updatedAt || null,
      },
      messages: messages.map((msg: any) => ({
        _id: String(msg._id),
        senderId: String(msg.sender),
        receiverId: String(msg.receiver),
        text: msg.text || "",
        imageUrl: msg.imageUrl || "",
        read: msg.read,
        createdAt: msg.createdAt,
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ otherUserId: string }> }
) {
  try {
    await connectToDatabase();

    const { otherUserId } = await params;
    const body = await req.json();
    const { uid, text, imageUrl } = body;

    if (!uid) {
      return NextResponse.json({ error: "uid is required" }, { status: 400 });
    }

    if ((!text || !String(text).trim()) && (!imageUrl || !String(imageUrl).trim())) {
      return NextResponse.json(
        { error: "Message must contain text or image." },
        { status: 400 }
      );
    }

    const userResult = await getUsers(uid, otherUserId);
    if ("error" in userResult) {
      return NextResponse.json({ error: userResult.error }, { status: userResult.status });
    }

    const { currentUser, otherUser } = userResult;

    const message = await Message.create({
      sender: currentUser._id,
      receiver: otherUser._id,
      text: text ? String(text).trim() : "",
      imageUrl: imageUrl ? String(imageUrl).trim() : "",
    });

    return NextResponse.json(
      {
        message: {
          _id: String(message._id),
          senderId: String(message.sender),
          receiverId: String(message.receiver),
          text: message.text || "",
          imageUrl: message.imageUrl || "",
          read: message.read || false,
          createdAt: message.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
