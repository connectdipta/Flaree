import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import { User } from "@/models/User";
import { MAX_PROFILE_PHOTOS, MIN_REQUIRED_INTERESTS } from "@/lib/interests";

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    console.log("Creating user with body:", body);
    const { firebaseUid, email, name, age, gender, interestedGender, bio, photos, interests, job, education, city, hometown, languages, relationshipGoal } = body;

    if (!firebaseUid || !email) {
      return NextResponse.json(
        { error: "firebaseUid and email are required" },
        { status: 400 }
      );
    }

    if (!Array.isArray(interests) || interests.length < MIN_REQUIRED_INTERESTS) {
      return NextResponse.json(
        { error: `Please choose at least ${MIN_REQUIRED_INTERESTS} interests.` },
        { status: 400 }
      );
    }

    if (!Array.isArray(photos) || photos.length === 0 || photos.length > MAX_PROFILE_PHOTOS) {
      return NextResponse.json(
        { error: `Please upload between 1 and ${MAX_PROFILE_PHOTOS} photos.` },
        { status: 400 }
      );
    }

    if (
      interestedGender &&
      !["Male", "Female", "Non-binary", "Other", "Everyone"].includes(interestedGender)
    ) {
      return NextResponse.json(
        { error: "Invalid interested gender value." },
        { status: 400 }
      );
    }

    // Check if user already exists by UID or Email
    const existingUser = await User.findOne({ 
      $or: [{ firebaseUid }, { email }]
    });
    
    if (existingUser) {
      if (existingUser.email === email && existingUser.firebaseUid !== firebaseUid) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please log in using the original method you signed up with." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "User already exists in the database" },
        { status: 409 }
      );
    }

    // Check if this is the first user (becomes admin)
    const userCount = await User.countDocuments();
    const role = userCount === 0 ? "admin" : "user";

    // Create the new user
    const newUser = await User.create({
      firebaseUid,
      email,
      name,
      age,
      gender,
      interestedGender: interestedGender || "Everyone",
      bio,
      photos,
      interests,
      job,
      education,
      city,
      hometown,
      relationshipGoal,
      role,
      languages: Array.isArray(languages) ? languages : [],
      location: {
        type: "Point",
        coordinates: [0, 0],
      },
    });

    return NextResponse.json(
      { message: "User profile created successfully", user: newUser },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating user profile:", error);
    return NextResponse.json(
      { 
        error: "Internal Server Error", 
        details: error.message,
        validationErrors: error.errors ? Object.keys(error.errors).map(key => ({ field: key, message: error.errors[key].message })) : null
      },
      { status: 500 }
    );
  }
}
