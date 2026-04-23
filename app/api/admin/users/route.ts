import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";
import { authenticateRequest } from "../../../../lib/jwt";

function requireAdmin(req: Request) {
  const auth = authenticateRequest(req);
  if (!auth) return { error: "Unauthorized", status: 401 };
  if (auth.role !== "admin") return { error: "Forbidden", status: 403 };
  return null;
}

export async function GET(req: Request) {
  try {
    const authErr = requireAdmin(req);
    if (authErr) return NextResponse.json({ error: authErr.error }, { status: authErr.status });

    await connectToDatabase();
    const users = await User.find({}).sort({ createdAt: -1 });
    return NextResponse.json({ users });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authErr = requireAdmin(req);
    if (authErr) return NextResponse.json({ error: authErr.error }, { status: authErr.status });

    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const deletedUser = await User.findByIdAndDelete(id);
    if (!deletedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "User deleted successfully" });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const authErr = requireAdmin(req);
    if (authErr) return NextResponse.json({ error: authErr.error }, { status: authErr.status });

    await connectToDatabase();
    
    const body = await req.json();
    const { targetUid, role } = body;

    if (!targetUid || !role) {
      return NextResponse.json({ error: "targetUid and role are required" }, { status: 400 });
    }

    if (role !== "admin" && role !== "user") {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const updatedUser = await User.findOneAndUpdate(
      { firebaseUid: targetUid },
      { $set: { role: role } },
      { new: true }
    );

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: `User role updated to ${role} successfully`, user: updatedUser });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
