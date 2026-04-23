import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import { Report } from "@/models/Report";
import { authenticateRequest } from "@/lib/jwt";

export async function POST(req: Request) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await connectToDatabase();
    const body = await req.json();
    const { reporterUid, reportedUserId, reason, details } = body;

    // Verify reporter matches auth
    if (auth.uid !== reporterUid) {
       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!reporterUid || !reportedUserId || !reason) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const reporter = await User.findOne({ firebaseUid: reporterUid });
    if (!reporter) {
      return NextResponse.json({ error: "Reporter not found" }, { status: 404 });
    }

    const report = await Report.create({
      reporter: reporter._id,
      reportedUser: reportedUserId,
      reason,
      details,
    });

    return NextResponse.json({ message: "Report submitted successfully", report }, { status: 201 });
  } catch (error: any) {
    console.error("Error submitting report:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
