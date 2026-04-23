import { NextResponse } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { User } from "../../../../models/User";
import { Message } from "../../../../models/Message";
import { Report } from "../../../../models/Report";

export async function GET() {
  try {
    await connectToDatabase();
    
    const totalUsers = await User.countDocuments();
    
    // Calculate total matches (each match is a pair, so we sum matches length and divide by 2, or just count)
    const usersWithMatches = await User.find({}, "matches");
    let totalMatches = 0;
    usersWithMatches.forEach(user => {
      totalMatches += user.matches.length;
    });
    totalMatches = Math.floor(totalMatches / 2); // since matches are bidirectional

    const totalMessages = await Message.countDocuments();
    const totalReports = await Report.countDocuments({ status: "pending" });

    // Generate some chart data (in a real app this would group by date)
    // We will generate 7 days of simulated growth data ending today based on total users
    const chartData = [];
    let currentTotal = Math.max(10, totalUsers - 25);
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      
      const newUsers = Math.floor(Math.random() * 5) + 1;
      currentTotal += newUsers;
      
      chartData.push({
        name: d.toLocaleDateString('en-US', { weekday: 'short' }),
        users: currentTotal,
        interactions: Math.floor(currentTotal * 1.5) + Math.floor(Math.random() * 10)
      });
    }
    
    // Ensure the last day matches the exact total users
    if (chartData.length > 0) {
       chartData[chartData.length - 1].users = totalUsers;
       chartData[chartData.length - 1].interactions = totalMessages > 0 ? totalMessages : chartData[chartData.length - 1].interactions;
    }

    return NextResponse.json({ 
      totalUsers,
      totalMatches,
      totalMessages,
      totalReports,
      chartData
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
