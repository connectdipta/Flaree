import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { Report } from "@/models/Report";
import { User } from "@/models/User";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    
    const reports = await Report.find()
      .populate("reporter", "name email")
      .populate("reportedUser", "name email photos")
      .sort({ createdAt: -1 });

    return NextResponse.json({ reports });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
