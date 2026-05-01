import { NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
// Re-touch for routing manifest refresh


import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import { MAX_PROFILE_PHOTOS, MIN_REQUIRED_INTERESTS } from "@/lib/interests";
import { authenticateRequest } from "@/lib/jwt";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    await connectToDatabase();
    const { uid } = await params;
    const { searchParams } = new URL(req.url);
    const allowMissing = searchParams.get("allowMissing") === "1";
    console.log("Fetching user profile for UID:", uid);

    const user = await User.findOne({ firebaseUid: uid });
    console.log("User found in database:", user ? "YES" : "NO");

    if (!user) {
      if (allowMissing) {
        return NextResponse.json({ user: null, exists: false });
      }
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Bootstrap logic: If this is the only user OR the specific admin email, make them admin
    const totalUsers = await User.countDocuments();
    if (user.role !== "admin") {
      if (totalUsers === 1 || user.email === "admin@flaree.com") {
        user.role = "admin";
        await user.save();
        console.log(`User ${user.email} promoted to admin.`);
      }
    }

    return NextResponse.json({ user });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const authPayload = authenticateRequest(req);
    if (!authPayload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { uid } = await params;

    // Ensure users can only update their own profile
    if (authPayload.uid !== uid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();

    delete body.firebaseUid;
    delete body.email;
    delete body.role;

    if (
      body.interestedGender &&
      !["Male", "Female", "Non-binary", "Other", "Everyone"].includes(body.interestedGender)
    ) {
      return NextResponse.json(
        { error: "Invalid interested gender value." },
        { status: 400 }
      );
    }

    if (body.interests && (!Array.isArray(body.interests) || body.interests.length < MIN_REQUIRED_INTERESTS)) {
      return NextResponse.json(
        { error: `Please choose at least ${MIN_REQUIRED_INTERESTS} interests.` },
        { status: 400 }
      );
    }

    if (body.photos && (!Array.isArray(body.photos) || body.photos.length === 0 || body.photos.length > MAX_PROFILE_PHOTOS)) {
      return NextResponse.json(
        { error: `Please upload between 1 and ${MAX_PROFILE_PHOTOS} photos.` },
        { status: 400 }
      );
    }

    const updatedUser = await User.findOneAndUpdate(
      { firebaseUid: uid },
      { $set: body },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Profile updated successfully", user: updatedUser });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const authPayload = authenticateRequest(req);
    if (!authPayload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { uid } = await params;

    // Ensure users can only delete their own account
    if (authPayload.uid !== uid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const deletedUser = await User.findOneAndDelete({ firebaseUid: uid });

    if (!deletedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Account deleted successfully" });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
