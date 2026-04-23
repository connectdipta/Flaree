import { NextResponse } from "next/server";
import connectToDatabase from "../../../../../lib/mongodb";
import { Support } from "../../../../../models/Support";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const { status } = await req.json();

    const ticket = await Support.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
