"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "../../../lib/firebase";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  User,
} from "firebase/auth";
import { uploadImagesToImgBB } from "../../../lib/imgbb";
import { INTEREST_OPTIONS, MAX_PROFILE_PHOTOS, MIN_REQUIRED_INTERESTS } from "../../../lib/interests";
import Link from "next/link";
import toast from "react-hot-toast";
import Image from "next/image";
import Logo from "../../../components/Logo";

export default function SignupPage() {
    const createGoogleProvider = () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      return provider;
    };

    const shouldFallbackToRedirect = (code?: string) => {
      return [
        "auth/popup-blocked",
        "auth/cancelled-popup-request",
        "auth/popup-closed-by-user",
      ].includes(code || "");
    };

  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [interestedGender, setInterestedGender] = useState("Everyone");
  const [bio, setBio] = useState("");
  const [job, setJob] = useState("");
  const [education, setEducation] = useState("");
  const [city, setCity] = useState("");
  const [hometown, setHometown] = useState("");
  const [relationshipGoal, setRelationshipGoal] = useState("Still figuring it out");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

  const completeGoogleIdentity = async (user: User, loadId?: string) => {
    setFirebaseUser(user);

    const res = await fetch(`/api/user/${user.uid}?allowMissing=1`);
    if (res.ok) {
      const data = await res.json();
      if (!data.user) {
        if (user.displayName) setName(user.displayName);
        if (loadId) toast.success("Identity linked.", { id: loadId });
        setStep(2);
        return;
      }
      if (loadId) toast.success("Identity recognized.", { id: loadId });
      window.location.href = "/";
      return;
    }

    if (user.displayName) setName(user.displayName);
    if (loadId) toast.success("Identity linked.", { id: loadId });
    setStep(2);
  };

  useEffect(() => {
    const handleRedirectAuth = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (!result?.user) return;
        const loadId = toast.loading("Finalizing Google identity...");
        await completeGoogleIdentity(result.user, loadId);
      } catch (err: any) {
        toast.error(err?.message || "Google sign-in failed");
      }
    };

    handleRedirectAuth();
  }, []);

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const loadId = toast.loading("Processing identity...");
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      setFirebaseUser(user);

      const res = await fetch(`/api/user/${user.uid}?allowMissing=1`);
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          toast.success("Welcome back.", { id: loadId });
          window.location.href = "/";
          return;
        }
      }

      toast.success("Account initialized.", { id: loadId });
      setStep(2);
    } catch (err: any) {
      toast.error(err.message || "Signup failed", { id: loadId });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setLoading(true);
    const loadId = toast.loading("Connecting to Google...");
    const isLocalhost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");

    try {
      const provider = createGoogleProvider();

      if (isLocalhost) {
        // On localhost: use popup (fast, convenient for development)
        const userCredential = await signInWithPopup(auth, provider);
        await completeGoogleIdentity(userCredential.user, loadId);
      } else {
        // On production: always use redirect (popups are blocked in deployed envs)
        toast.loading("Redirecting to Google...", { id: loadId });
        await signInWithRedirect(auth, provider);
        // Page will reload after redirect returns — handled in useEffect above
      }
    } catch (err: any) {
      console.error("Google Signup Error:", err);
      toast.error(err.message || "Signup failed", { id: loadId });
      setLoading(false);

    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const totalFiles = [...photoFiles, ...newFiles].slice(0, MAX_PROFILE_PHOTOS);
      if (newFiles.length + photoFiles.length > MAX_PROFILE_PHOTOS) {
        toast.error(`You can upload up to ${MAX_PROFILE_PHOTOS} photos only.`);
      }
      setPhotoFiles(totalFiles);
      setPhotoPreviews(totalFiles.map(file => URL.createObjectURL(file)));
    }
  };

  const goToUploadStep = () => {
    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    const parsedAge = parseInt(age, 10);
    if (Number.isNaN(parsedAge) || parsedAge < 18) {
      toast.error("Age must be 18 or above.");
      return;
    }

    if (selectedInterests.length < MIN_REQUIRED_INTERESTS) {
      toast.error(`Choose at least ${MIN_REQUIRED_INTERESTS} interests.`);
      return;
    }

    setStep(3);
  };

  const handleFinalize = async () => {
    if (!firebaseUser) return;
    if (selectedInterests.length < MIN_REQUIRED_INTERESTS) {
      toast.error(`Choose at least ${MIN_REQUIRED_INTERESTS} interests.`);
      return;
    }
    if (photoFiles.length === 0 || photoFiles.length > MAX_PROFILE_PHOTOS) {
      toast.error(`Upload between 1 and ${MAX_PROFILE_PHOTOS} photos.`);
      return;
    }

    setLoading(true);
    const loadId = toast.loading("Finalizing your profile...");

    try {
      const photoUrls = await uploadImagesToImgBB(photoFiles, {
        concurrency: 4,
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.8,
      });

      if (photoUrls.length === 0) {
        throw new Error("Photo upload failed. Please try again.");
      }

      const response = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firebaseUid: firebaseUser.uid,
          email: firebaseUser.email,
          name,
          age: parseInt(age),
          gender,
          interestedGender,
          bio,
          job,
          education,
          city,
          hometown,
          relationshipGoal,
          photos: photoUrls,
          interests: selectedInterests,
          languages: [], // Default to empty for now
        }),
      });

      if (!response.ok) throw new Error("Failed to finalize identity");

      toast.success("Welcome to Flaree.", { id: loadId });
      window.location.href = "/";
    } catch (err: any) {
      toast.error(err.message, { id: loadId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative py-8">
      <div className="spark-layer" />

      <div className="w-full max-w-xl glass-panel p-6 sm:p-8 rounded-3xl sm:rounded-[2rem] relative z-10 animate-view-in shadow-2xl border border-white/10">

        {/* Progress System */}
        <div className="flex items-center justify-between mb-8 sm:mb-12 lg:mb-16 px-1 sm:px-4 gap-2 sm:gap-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex flex-col items-center gap-3">
              <div className={`w-12 h-1.5 rounded-full transition-all duration-700 ${step >= s ? "bg-primary shadow-lg shadow-primary/40" : "bg-white/5"}`} />
              <span className={`text-[10px] font-black uppercase tracking-widest ${step >= s ? "text-primary" : "text-white/20"}`}>Phase 0{s}</span>
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-10">
            <div className="text-center">
              <div className="flex justify-center mb-4 sm:mb-5">
                <Logo size="md" />
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-2 sm:mb-2.5 tracking-tighter font-cormorant">Signup</h1>
              <p className="text-muted font-bold text-[9px] sm:text-[10px] uppercase tracking-[0.25em]">Start your journey</p>
            </div>

            <form onSubmit={handleEmailSignup} className="space-y-3.5 sm:space-y-4">
              <input 
                type="email" 
                placeholder="Secure Email Address" 
                className="w-full bg-white/5 border-2 border-white/10 p-3.5 sm:p-4 rounded-[16px] sm:rounded-[20px] outline-none focus:border-primary transition-all text-sm sm:text-base text-white font-medium" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
              />
              <input 
                type="password" 
                placeholder="Personal Password" 
                className="w-full bg-white/5 border-2 border-white/10 p-3.5 sm:p-4 rounded-[16px] sm:rounded-[20px] outline-none focus:border-primary transition-all text-sm sm:text-base text-white font-medium" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
              />
              <button 
                type="submit" 
                disabled={loading} 
                className="w-full py-3.5 sm:py-4 rounded-[16px] sm:rounded-[20px] bg-gradient-to-r from-primary to-[#ff6f8a] text-white font-black text-[10px] uppercase tracking-[0.15em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-primary/30 mt-2"
              >
                Login
              </button>
            </form>

            <div className="flex items-center gap-6 text-white/5">
              <div className="flex-1 h-px bg-current" />
              <span className="text-[10px] font-black tracking-widest text-muted">OR CONNECT</span>
              <div className="flex-1 h-px bg-current" />
            </div>

            <button
              onClick={handleGoogleSignup}
              disabled={loading}
              className="w-full py-4 sm:py-5 rounded-[18px] sm:rounded-[24px] bg-white text-black font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-4 hover:scale-[1.02] transition-all shadow-xl"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Google Login
            </button>

            <p className="text-center text-muted font-bold text-[9px] sm:text-[10px] uppercase tracking-widest mt-6 sm:mt-8">
              Already archived? <Link href="/login" className="text-primary hover:underline ml-2">Login</Link>
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-10">
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 tracking-tighter font-cormorant">Your Identity</h1>
              <p className="text-muted font-bold text-xs uppercase tracking-[0.2em]">Profile Architecture</p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Full Name"
                  className="bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <input
                  type="number"
                  placeholder="Age"
                  className="bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  required
                />
              </div>

              <select
                className="w-full bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium appearance-none cursor-pointer"
                style={{ colorScheme: "dark" }}
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="Male" className="bg-[#1a1a24]">Male Identity</option>
                <option value="Female" className="bg-[#1a1a24]">Female Identity</option>
                <option value="Non-binary" className="bg-[#1a1a24]">Non-binary Identity</option>
                <option value="Other" className="bg-[#1a1a24]">Other Identity</option>
              </select>

              <select
                className="w-full bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium appearance-none cursor-pointer"
                style={{ colorScheme: "dark" }}
                value={interestedGender}
                onChange={(e) => setInterestedGender(e.target.value)}
              >
                <option value="Everyone" className="bg-[#1a1a24]">Interested in Everyone</option>
                <option value="Male" className="bg-[#1a1a24]">Interested in Male</option>
                <option value="Female" className="bg-[#1a1a24]">Interested in Female</option>
                <option value="Non-binary" className="bg-[#1a1a24]">Interested in Non-binary</option>
                <option value="Other" className="bg-[#1a1a24]">Interested in Other</option>
              </select>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Job Title (e.g. Architect)"
                  className="bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium"
                  value={job}
                  onChange={(e) => setJob(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Education (e.g. Yale)"
                  className="bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Current City"
                  className="bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Hometown"
                  className="bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium"
                  value={hometown}
                  onChange={(e) => setHometown(e.target.value)}
                />
              </div>

              <select
                className="w-full bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[18px] sm:rounded-[24px] outline-none focus:border-primary transition-all text-base sm:text-lg text-white font-medium appearance-none cursor-pointer"
                style={{ colorScheme: "dark" }}
                value={relationshipGoal}
                onChange={(e) => setRelationshipGoal(e.target.value)}
              >
                <option value="Long-term partner" className="bg-[#1a1a24]">Long-term partner</option>
                <option value="Long-term, open to short" className="bg-[#1a1a24]">Long-term, open to short</option>
                <option value="Short-term, open to long" className="bg-[#1a1a24]">Short-term, open to long</option>
                <option value="Short-term fun" className="bg-[#1a1a24]">Short-term fun</option>
                <option value="New friends" className="bg-[#1a1a24]">New friends</option>
                <option value="Still figuring it out" className="bg-[#1a1a24]">Still figuring it out</option>
              </select>

              <textarea
                placeholder="A statement of your personality..."
                className="w-full bg-white/5 border-2 border-white/10 p-4 sm:p-5 rounded-[24px] sm:rounded-[32px] h-32 outline-none focus:border-primary transition-all text-base sm:text-lg resize-none text-white font-medium leading-relaxed"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />

              <div className="space-y-4 pt-4">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">
                  Interests ({selectedInterests.length}/{INTEREST_OPTIONS.length})
                </p>
                <p className="text-white/50 text-xs">Choose at least {MIN_REQUIRED_INTERESTS} interests.</p>
                <div className="max-h-[260px] overflow-y-auto pr-1 flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map(interest => (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => setSelectedInterests(p => p.includes(interest) ? p.filter(i => i !== interest) : [...p, interest])}
                      className={`px-5 py-2.5 rounded-full text-[11px] font-black uppercase tracking-widest border-2 transition-all ${selectedInterests.includes(interest)
                          ? "bg-primary border-primary text-white shadow-xl shadow-primary/20"
                          : "bg-white/5 border-white/5 text-muted hover:border-white/20"
                        }`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={goToUploadStep}
                className="w-full py-5 rounded-[24px] bg-secondary text-white font-black text-xs uppercase tracking-[0.2em] hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-secondary/30 mt-6"
              >
                Next: Asset Upload
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-10">
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 tracking-tighter font-cormorant">Visual Assets</h1>
              <p className="text-muted font-bold text-xs uppercase tracking-[0.2em]">Media Integration</p>
              <p className="text-white/50 text-xs mt-4">
                Upload up to {MAX_PROFILE_PHOTOS} photos. The first photo is your profile photo.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {photoPreviews.map((preview, i) => (
                <div key={i} className="relative aspect-square rounded-[24px] overflow-hidden border-2 border-primary shadow-2xl">
                  <Image src={preview} alt="" fill className="object-cover" />
                  <button
                    onClick={() => {
                      const newFiles = photoFiles.filter((_, idx) => idx !== i);
                      setPhotoFiles(newFiles);
                      setPhotoPreviews(newFiles.map(f => URL.createObjectURL(f)));
                    }}
                    className="absolute top-2 right-2 w-8 h-8 bg-black/80 text-white rounded-full flex items-center justify-center text-xl z-10 font-light"
                  >
                    ×
                  </button>
                </div>
              ))}
              {photoFiles.length < MAX_PROFILE_PHOTOS && (
                <label className="aspect-square rounded-[24px] border-4 border-dashed border-white/5 bg-white/5 flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-all text-white/20 hover:text-primary">
                  <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                  <span className="text-4xl font-light">+</span>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] mt-2">Add</span>
                </label>
              )}
            </div>

            <p className="text-white/50 text-xs text-center">{photoFiles.length}/{MAX_PROFILE_PHOTOS} photos selected</p>

            <button
              onClick={handleFinalize}
              disabled={loading || photoFiles.length === 0}
              className="w-full py-5 rounded-[24px] bg-primary text-white font-black text-xs uppercase tracking-[0.2em] hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-primary/30 mt-6 disabled:opacity-50"
            >
              Initialize Profile
            </button>
          </div>
        )}

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center z-50 rounded-[28px] sm:rounded-[40px] lg:rounded-[48px]">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-2xl shadow-primary/40"></div>
            <p className="text-primary font-black text-[10px] uppercase tracking-[0.3em] mt-8 animate-pulse">Establishing Connection</p>
          </div>
        )}
      </div>
    </div>
  );
}
