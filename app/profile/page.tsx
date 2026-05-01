"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { signOut as firebaseSignOut, deleteUser } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";
import Sidebar from "../../components/Sidebar";
import PageHeader from "../../components/PageHeader";
import Image from "next/image";
import { uploadImagesToImgBB } from "../../lib/imgbb";
import { INTEREST_OPTIONS, MAX_PROFILE_PHOTOS, MIN_REQUIRED_INTERESTS } from "../../lib/interests";
import Swal from "sweetalert2";
import { signOut as nextAuthSignOut } from "next-auth/react";

export default function ProfilePage() {
  const router = useRouter();
  const { user, dbUser, loading: authLoading, refreshDbUser, getAuthHeaders } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editInterestedGender, setEditInterestedGender] = useState("Everyone");
  const [editInterests, setEditInterests] = useState<string[]>([]);
  const [editJob, setEditJob] = useState("");
  const [editEducation, setEditEducation] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editHometown, setEditHometown] = useState("");
  const [editRelationshipGoal, setEditRelationshipGoal] = useState("Still figuring it out");
  const [editPhotos, setEditPhotos] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [auraStats, setAuraStats] = useState([
    { label: "Creative", score: 92, color: "from-secondary to-purple-500" },
    { label: "Adventurous", score: 85, color: "from-primary to-pink-500" },
    { label: "Introverted", score: 45, color: "from-white/20 to-white/40" },
    { label: "Tech-Savvy", score: 98, color: "from-blue-500 to-cyan-400" },
  ]);

  const recalibrateAura = () => {
    const loadId = toast.loading("Analyzing your digital soul...");
    setTimeout(() => {
      setAuraStats(prev => prev.map(s => ({
        ...s,
        score: Math.floor(Math.random() * 40) + 60 // 60-100 range
      })));
      toast.success("Aura recalibrated based on recent activity!", { id: loadId });
    }, 2000);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
    if (dbUser) {
      setEditName(dbUser.name || "");
      setEditBio(dbUser.bio || "");
      setEditInterestedGender(dbUser.interestedGender || "Everyone");
      setEditInterests(dbUser.interests || []);
      setEditJob(dbUser.job || "");
      setEditEducation(dbUser.education || "");
      setEditCity(dbUser.city || "");
      setEditHometown(dbUser.hometown || "");
      setEditRelationshipGoal(dbUser.relationshipGoal || "Still figuring it out");
      setEditPhotos(dbUser.photos || []);
      fetchBlockedUsers();
    }
  }, [user, authLoading, router, dbUser]);

  const fetchBlockedUsers = async () => {
    if (!user) return;
    setLoadingBlocks(true);
    try {
      const res = await fetch(`/api/user/blocked?uid=${user.uid}`);
      if (res.ok) {
        const data = await res.json();
        setBlockedUsers(data.blocked || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBlocks(false);
    }
  };

  const unblockUser = async (targetUid: string) => {
    if (!user) return;
    const loadId = toast.loading("Unblocking...");
    try {
      const res = await fetch("/api/user/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentUid: user.uid,
          targetUid,
          action: "unblock"
        })
      });
      if (res.ok) {
        toast.success("User unblocked", { id: loadId });
        fetchBlockedUsers();
        if (refreshDbUser) await refreshDbUser();
      } else {
        throw new Error("Failed to unblock");
      }
    } catch (e) {
      toast.error("Error unblocking", { id: loadId });
    }
  };

  const toggleInterest = (interest: string) => {
    setEditInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const selected = Array.from(e.target.files);
    const availableSlots = MAX_PROFILE_PHOTOS - editPhotos.length;

    if (availableSlots <= 0) {
      toast.error(`You already reached ${MAX_PROFILE_PHOTOS} photos.`);
      return;
    }

    const filesToUpload = selected.slice(0, availableSlots);
    if (filesToUpload.length < selected.length) {
      toast.error(`Only ${availableSlots} more photo(s) can be uploaded.`);
    }

    setUploadingPhotos(true);
    const loadId = toast.loading("Uploading photos...");

    try {
      const uploadedUrls = await uploadImagesToImgBB(filesToUpload, {
        concurrency: 4,
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.8,
      });

      if (uploadedUrls.length === 0) {
        throw new Error("No photos were uploaded.");
      }

      setEditPhotos((prev) => [...prev, ...uploadedUrls]);
      toast.success(`${uploadedUrls.length} photo(s) uploaded.`, { id: loadId });
    } catch (err: any) {
      toast.error(err.message || "Failed to upload photos.", { id: loadId });
    } finally {
      setUploadingPhotos(false);
      e.target.value = "";
    }
  };

  const removePhoto = (index: number) => {
    setEditPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const makeProfilePhoto = (index: number) => {
    setEditPhotos((prev) => {
      const selected = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [selected, ...rest];
    });
  };

  const handleSave = async () => {
    if (!user) return;

    if (editInterests.length < MIN_REQUIRED_INTERESTS) {
      toast.error(`Choose at least ${MIN_REQUIRED_INTERESTS} interests.`);
      return;
    }

    if (editPhotos.length === 0 || editPhotos.length > MAX_PROFILE_PHOTOS) {
      toast.error(`You must keep between 1 and ${MAX_PROFILE_PHOTOS} photos.`);
      return;
    }

    setSaving(true);
    const loadId = toast.loading("Updating profile...");

    const updatedData = {
      name: editName,
      bio: editBio,
      interestedGender: editInterestedGender,
      interests: editInterests,
      photos: editPhotos,
      job: editJob,
      education: editEducation,
      city: editCity,
      hometown: editHometown,
      relationshipGoal: editRelationshipGoal,
    };

    try {
      const res = await fetch(`/api/user/${user.uid}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedData),
      });

      if (!res.ok) throw new Error("Failed to update profile");

      await refreshDbUser();
      setIsEditing(false);
      toast.success("Profile updated!", { id: loadId });
    } catch (err: any) {
      toast.error(err.message, { id: loadId });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;

    const result = await Swal.fire({
      title: "Delete Account?",
      text: "This action cannot be undone. All your data will be permanently deleted from Flaree.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#3f3f46",
      confirmButtonText: "Yes, delete my account",
      cancelButtonText: "Cancel",
      background: "#0f0f14",
      color: "#fff",
      customClass: {
        popup: "rounded-[32px] border border-white/10 shadow-2xl",
        confirmButton: "rounded-xl px-6 py-3 font-bold",
        cancelButton: "rounded-xl px-6 py-3 font-bold"
      }
    });

    if (!result.isConfirmed) return;

    setSaving(true);
    const loadId = toast.loading("Deleting your account...");

    try {
      // Delete from MongoDB
      const mongoRes = await fetch(`/api/user/${user.uid}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!mongoRes.ok) throw new Error("Failed to delete account from database");

      // Delete from Firebase when the current session is actually a Firebase user
      if (auth.currentUser && auth.currentUser.uid === user.uid) {
        await deleteUser(auth.currentUser);
      }

      await nextAuthSignOut({ redirect: false });
      await firebaseSignOut(auth);

      toast.success("Account deleted successfully.", { id: loadId });
      router.replace("/login");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete account", { id: loadId });
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !dbUser) return (
    <div className="flex h-screen items-center justify-center bg-[#0f0f14]">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row">
      <Sidebar />
      
      <main className="flex-1 lg:ml-[280px] relative overflow-y-auto pb-28 lg:pb-8">
        <div className="absolute top-0 left-0 right-0">
          <PageHeader title="Profile" description="Manage your identity and preferences" />
        </div>
        <div className="spark-layer" />
        
        <div className="max-w-6xl mx-auto p-6 sm:p-12 lg:p-16">
          <div className="h-20 sm:h-24" /> {/* Spacer for header */}
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel p-10 sm:p-14 rounded-[48px] mb-12 shadow-2xl relative"
          >
            <div className="flex flex-col md:flex-row gap-12 items-center md:items-start text-center md:text-left">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative shrink-0 w-56 h-56 sm:w-64 sm:h-64"
              >
                <Image 
                  src={dbUser?.photos?.[0] || "https://via.placeholder.com/400"} 
                  alt={dbUser?.name || "Profile"} 
                  fill
                  className="rounded-[48px] object-cover border-8 border-white/5 shadow-2xl"
                  sizes="256px"
                  unoptimized
                />
              </motion.div>

              <div className="flex-1 w-full flex flex-col justify-center h-full pt-4">
                {isEditing ? (
                  <motion.input 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    type="text" 
                    value={editName} 
                    onChange={(e) => setEditName(e.target.value)} 
                    className="bg-white/5 border-2 border-white/10 rounded-2xl p-5 text-4xl sm:text-6xl font-black text-white mb-6 outline-none focus:border-primary transition-all w-full"
                  />
                ) : (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <h1 className="text-6xl sm:text-7xl font-black mb-3 tracking-tighter text-white">
                      {dbUser?.name} <span className="text-white/20 font-light">{dbUser?.age}</span>
                    </h1>
                  </motion.div>
                )}
                
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                  className="space-y-2 mb-10"
                >
                  <p className="text-muted text-xl font-medium tracking-tight">
                    {dbUser?.gender} • {dbUser?.email}
                  </p>
                  {(dbUser?.job || dbUser?.education) && (
                    <p className="text-white/40 text-sm font-bold tracking-widest uppercase">
                      {dbUser.job} {dbUser.job && dbUser.education ? "•" : ""} {dbUser.education}
                    </p>
                  )}
                  {(dbUser?.city || dbUser?.hometown) && (
                    <p className="text-white/20 text-[10px] font-bold tracking-widest uppercase">
                      Lives in {dbUser.city || "Unknown"} {dbUser.hometown ? `• From ${dbUser.hometown}` : ""}
                    </p>
                  )}
                  {dbUser?.relationshipGoal && (
                    <p className="text-secondary text-xs font-black tracking-widest uppercase mt-2">
                      Looking for: {dbUser.relationshipGoal}
                    </p>
                  )}
                </motion.div>

                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-left">
                    <div className="space-y-4">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Interested In</label>
                        <select
                          value={editInterestedGender}
                          onChange={(e) => setEditInterestedGender(e.target.value)}
                          className="w-full bg-white/5 border-2 border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary transition-all cursor-pointer appearance-none"
                          style={{ colorScheme: "dark" }}
                        >
                          <option value="Everyone" className="bg-[#1a1a24]">Everyone</option>
                          <option value="Male" className="bg-[#1a1a24]">Male</option>
                          <option value="Female" className="bg-[#1a1a24]">Female</option>
                          <option value="Non-binary" className="bg-[#1a1a24]">Non-binary</option>
                          <option value="Other" className="bg-[#1a1a24]">Other</option>
                        </select>
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Job Title</label>
                       <input 
                         type="text" 
                         value={editJob}
                         placeholder="e.g. Designer, Pilot"
                         onChange={e => setEditJob(e.target.value)}
                         className="w-full bg-white/5 border-2 border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary transition-all"
                       />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Education</label>
                       <input 
                         type="text" 
                         value={editEducation}
                         placeholder="e.g. Stanford University"
                         onChange={e => setEditEducation(e.target.value)}
                         className="w-full bg-white/5 border-2 border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary transition-all"
                       />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Current City</label>
                       <input 
                         type="text" 
                         value={editCity}
                         placeholder="e.g. New York"
                         onChange={e => setEditCity(e.target.value)}
                         className="w-full bg-white/5 border-2 border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary transition-all"
                       />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Hometown</label>
                       <input 
                         type="text" 
                         value={editHometown}
                         placeholder="e.g. London"
                         onChange={e => setEditHometown(e.target.value)}
                         className="w-full bg-white/5 border-2 border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary transition-all"
                       />
                    </div>
                    <div className="space-y-4">
                       <label className="text-[10px] font-black uppercase tracking-widest text-white/30 ml-2">Relationship Goal</label>
                       <select
                         value={editRelationshipGoal}
                         onChange={(e) => setEditRelationshipGoal(e.target.value)}
                         className="w-full bg-white/5 border-2 border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary transition-all cursor-pointer appearance-none"
                         style={{ colorScheme: "dark" }}
                       >
                         <option value="Long-term partner" className="bg-[#1a1a24]">Long-term partner</option>
                         <option value="Long-term, open to short" className="bg-[#1a1a24]">Long-term, open to short</option>
                         <option value="Short-term, open to long" className="bg-[#1a1a24]">Short-term, open to long</option>
                         <option value="Short-term fun" className="bg-[#1a1a24]">Short-term fun</option>
                         <option value="New friends" className="bg-[#1a1a24]">New friends</option>
                         <option value="Still figuring it out" className="bg-[#1a1a24]">Still figuring it out</option>
                       </select>
                    </div>
                  </div>
                ) : (
                  <div className="mb-6 space-y-1">
                    <p className="text-white/60 text-sm">
                      Interested in: {dbUser?.interestedGender || "Everyone"}
                    </p>
                  </div>
                )}
                
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="flex flex-wrap gap-4 justify-center md:justify-start"
                >
                  {isEditing ? (
                    <>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSave} 
                        disabled={saving} 
                        className="px-10 py-4 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-sm uppercase tracking-widest shadow-xl shadow-primary/20 hover:shadow-primary/40 transition-all disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsEditing(false)} 
                        disabled={saving} 
                        className="px-10 py-4 rounded-2xl bg-white/10 border border-white/20 text-white font-bold text-sm uppercase tracking-widest hover:bg-white/20 transition-all disabled:opacity-50"
                      >
                        Cancel
                      </motion.button>
                    </>
                  ) : (
                    <>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsEditing(true)} 
                        className="px-10 py-4 rounded-2xl bg-white text-black font-bold text-sm uppercase tracking-widest shadow-2xl hover:shadow-2xl transition-all"
                      >
                        Edit Profile
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={async () => {
                          const result = await Swal.fire({
                            title: "Sign Out?",
                            text: "Are you sure you want to log out of Flaree?",
                            icon: "question",
                            showCancelButton: true,
                            confirmButtonColor: "#ef4444",
                            cancelButtonColor: "#3f3f46",
                            confirmButtonText: "Yes, logout",
                            background: "#0f0f14",
                            color: "#fff",
                            customClass: {
                              popup: "rounded-[32px] border border-white/10 shadow-2xl",
                              confirmButton: "rounded-xl px-6 py-3 font-bold",
                              cancelButton: "rounded-xl px-6 py-3 font-bold"
                            }
                          });
                          if (result.isConfirmed) {
                            Promise.all([
                              nextAuthSignOut({ redirect: false }),
                              firebaseSignOut(auth),
                            ]).finally(() => router.push("/login"));
                          }
                        }} 
                        className="px-10 py-4 rounded-2xl border-2 border-white/10 text-white font-bold text-sm uppercase tracking-widest hover:bg-white/5 transition-all"
                      >
                        Sign Out
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleDeleteAccount}
                        disabled={saving}
                        className="px-10 py-4 rounded-2xl border-2 border-red-500/50 text-red-400 font-bold text-sm uppercase tracking-widest hover:bg-red-500/10 transition-all disabled:opacity-50"
                      >
                        Delete Account
                      </motion.button>
                    </>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-10">
            <div className="xl:col-span-2 space-y-10">
              {/* Block List Section */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22 }}
                className="glass-panel p-10 rounded-[48px] shadow-xl"
              >
                <div className="flex items-center justify-between mb-8">
                   <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-red-500">Security: Block List</h2>
                   <span className="text-white/20 text-[10px] font-bold">{blockedUsers.length} users</span>
                </div>
                
                {loadingBlocks ? (
                  <div className="h-20 flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  </div>
                ) : blockedUsers.length > 0 ? (
                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                    {blockedUsers.map((block) => (
                      <div key={block._id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-full bg-white/10 overflow-hidden relative border border-white/10">
                             {block.photos?.[0] && <Image src={block.photos[0]} alt="" fill className="object-cover" unoptimized />}
                           </div>
                           <div>
                              <p className="text-sm font-bold text-white">{block.name}</p>
                              <p className="text-[10px] text-white/40 uppercase tracking-widest">{block.gender}</p>
                           </div>
                        </div>
                        <button 
                          onClick={() => unblockUser(block.firebaseUid)}
                          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[10px] font-black text-white transition-all uppercase tracking-widest"
                        >
                          Unblock
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-3xl border border-dashed border-white/10 text-center">
                    <p className="text-white/30 text-sm font-medium">Your block list is empty.</p>
                  </div>
                )}
              </motion.section>

              {/* AI Aura Analysis */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="glass-panel p-10 rounded-[48px] shadow-xl relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-secondary/5 blur-3xl group-hover:bg-secondary/10 transition-all"></div>
                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-secondary/80 to-purple-600/80 flex items-center justify-center text-white shadow-lg shadow-secondary/20">
                      ✨
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white tracking-tight">AI Aura Analysis</h2>
                      <p className="text-xs text-white/50">Based on your activity & bio</p>
                    </div>
                  </div>
                               <div className="space-y-6">
                    {auraStats.map((stat, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between text-sm font-bold text-white mb-2">
                          <span>{stat.label}</span>
                          <span>{stat.score}%</span>
                        </div>
                        <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${stat.score}%` }}
                            transition={{ duration: 1.5, delay: 0.5 + (idx * 0.1), ease: "easeOut" }}
                            className={`h-full bg-gradient-to-r ${stat.color} rounded-full relative`}
                          >
                             <div className="absolute inset-0 bg-white/20 w-1/2 blur-sm animate-[pulse_2s_ease-in-out_infinite]"></div>
                          </motion.div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8">
                     <button 
                       onClick={recalibrateAura}
                       className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white/70 font-bold text-xs uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all"
                     >
                       Recalibrate Aura
                     </button>
                  </div>
                </div>
              </motion.section>

              {/* Profile Verified */}
              <motion.section
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 transition={{ delay: 0.28 }}
                 className="glass-panel p-8 rounded-[32px] shadow-xl flex items-center gap-6"
              >
                <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-500 text-2xl flex-shrink-0">
                  🛡️
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">Profile Verified</h3>
                  <p className="text-sm text-white/60">Your identity has been confirmed by Flaree AI.</p>
                </div>
              </motion.section>
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-panel p-10 rounded-[48px] shadow-xl"
              >
                <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary mb-8">Biography</h2>
                {isEditing ? (
                  <motion.textarea 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    value={editBio} 
                    onChange={(e) => setEditBio(e.target.value)} 
                    className="w-full bg-white/5 border-2 border-white/10 rounded-[32px] p-8 h-48 text-xl text-white outline-none focus:border-primary transition-all resize-none"
                  />
                ) : (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-2xl sm:text-3xl text-white/90 leading-relaxed font-medium italic"
                  >
                    &quot;{dbUser?.bio || "No bio yet."}&quot;
                  </motion.p>
                )}
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="glass-panel p-10 rounded-[48px] shadow-xl"
              >
                <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary mb-8">Interests</h2>
                {isEditing ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <p className="text-white/50 text-xs mb-4">
                      Choose at least {MIN_REQUIRED_INTERESTS} interests ({editInterests.length}/{INTEREST_OPTIONS.length})
                    </p>
                    <div className="max-h-[240px] overflow-y-auto pr-1 flex flex-wrap gap-3">
                      {INTEREST_OPTIONS.map((interest) => {
                        const selected = editInterests.includes(interest);
                        return (
                          <button
                            key={interest}
                            type="button"
                            onClick={() => toggleInterest(interest)}
                            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                              selected
                                ? "bg-primary border-primary text-white"
                                : "bg-white/5 border-white/10 text-white/70 hover:border-white/30"
                            }`}
                          >
                            {interest}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {dbUser?.interests?.map((interest: string, idx: number) => (
                      <motion.span
                        key={interest}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.05 }}
                        className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-white text-sm font-bold tracking-tight"
                      >
                        {interest}
                      </motion.span>
                    ))}
                  </div>
                )}
              </motion.section>
            </div>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="glass-panel p-10 rounded-[48px] h-fit shadow-xl"
            >
              <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary mb-8">Gallery</h2>
              {isEditing && (
                <div className="mb-6">
                  <label className="inline-flex cursor-pointer items-center gap-3 rounded-2xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10 transition-all">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoSelect}
                      disabled={uploadingPhotos || editPhotos.length >= MAX_PROFILE_PHOTOS}
                    />
                    {uploadingPhotos ? "Uploading..." : "Upload Photos"}
                  </label>
                  <p className="text-white/50 text-xs mt-3">
                    {editPhotos.length}/{MAX_PROFILE_PHOTOS} photos. First image is your profile photo.
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-5">
                {(isEditing ? editPhotos : dbUser?.photos || []).map((photo: string, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className={`relative rounded-3xl overflow-hidden group shadow-lg ${
                      i === 0 ? "col-span-2 aspect-video" : "aspect-square"
                    }`}
                  >
                    <Image 
                      src={photo} 
                      alt="" 
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-110" 
                      sizes="300px"
                      unoptimized
                    />
                    {isEditing && (
                      <div className="absolute top-2 right-2 z-10 flex gap-2">
                        {i !== 0 && (
                          <button
                            type="button"
                            onClick={() => makeProfilePhoto(i)}
                            className="rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold text-white"
                          >
                            Profile
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(i)}
                          className="h-7 w-7 rounded-full bg-black/70 text-white"
                        >
                          x
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </motion.section>
          </div>
        </div>
      </main>
    </div>
  );
}
