import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { Support } from "../../../../models/Support";

export async function GET() {
  try {
    await connectToDatabase();
    
    const tickets = await Support.find({})
      .populate("user", "name email photos")
      .sort({ createdAt: -1 });

    return NextResponse.json({ tickets });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
