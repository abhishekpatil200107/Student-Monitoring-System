import {
  User,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  CalendarDays,
  Hash,
  Pencil,
  Check,
  X,
  Sparkles,
} from "lucide-react";

import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getMyProfile, updateMyProfile } from "../../services/studentService";

function Profile() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await getMyProfile();
      setStudent(data);
      setEditForm({
        name: data.name || "",
        phone: data.phone || "",
        address: data.address || "",
      });
    } catch (error) {
      console.error("PROFILE ERROR:", error);
      setError(
        error.response?.data?.detail ||
        error.response?.data?.message ||
        "Unable to load student profile"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await updateMyProfile(editForm);
      setStudent(res);
      toast.success("Profile information updated successfully!");
      setEditModalOpen(false);
    } catch (err) {
      console.error("Save profile error:", err);
      toast.error(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  // Loading
  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"></div>

          <p className="mt-4 text-slate-500">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="space-y-8">

        <div>
          <h1 className="text-4xl font-bold text-slate-800">
            My Profile
          </h1>

          <p className="mt-2 text-slate-500">
            View and manage your personal and academic information.
          </p>
        </div>

        <Card>
          <div className="rounded-xl bg-red-50 p-6 text-center">

            <p className="font-semibold text-red-700">
              {error}
            </p>

            <button
              onClick={loadProfile}
              className="mt-4 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Try Again
            </button>

          </div>
        </Card>

      </div>
    );
  }

  // No student
  if (!student) {
    return (
      <Card>
        <div className="p-6 text-center text-slate-500">
          Student profile not found.
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-8">

      {/* Header */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-800 tracking-tight">
            My Profile
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            View and update your personal and academic information.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          icon={Pencil}
          onClick={() => setEditModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-500 font-bold px-4 shadow-lg shadow-blue-500/20 text-white shrink-0 self-start sm:self-auto"
        >
          Update Profile Info
        </Button>
      </div>


      {/* Profile Header */}

      <Card>

        <div className="flex flex-col gap-6 md:flex-row md:items-center">

          <img
            src={
              student.profile
                ? `http://127.0.0.1:8000${student.profile}`
                : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    student.name
                  )}&background=2563eb&color=fff&size=128`
            }
            alt={student.name}
            className="h-28 w-28 rounded-full object-cover"
          />

          <div>

            <h2 className="text-2xl font-bold text-slate-800">
              {student.name}
            </h2>

            <p className="mt-1 text-slate-500">
              {student.department}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">

              <span className="rounded-full bg-blue-100 px-4 py-1 text-sm font-semibold text-blue-700">
                {student.year}
              </span>

              <span className="rounded-full bg-green-100 px-4 py-1 text-sm font-semibold text-green-700">
                Division {student.division}
              </span>

              <span
                className={`rounded-full px-4 py-1 text-sm font-semibold ${
                  student.status === "Active"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {student.status}
              </span>

            </div>

          </div>

        </div>

      </Card>


      {/* Personal Information */}

      <Card>

        <div className="mb-6">

          <h2 className="text-xl font-bold text-slate-800">
            Personal Information
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your basic personal details
          </p>

        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

          <ProfileItem
            icon={User}
            label="Full Name"
            value={student.name}
          />

          <ProfileItem
            icon={Hash}
            label="Roll Number"
            value={student.roll_no}
          />

          <ProfileItem
            icon={Mail}
            label="Email"
            value={student.email}
          />

          <ProfileItem
            icon={Phone}
            label="Phone"
            value={student.phone}
          />

        </div>

      </Card>


      {/* Academic Information */}

      <Card>

        <div className="mb-6">

          <h2 className="text-xl font-bold text-slate-800">
            Academic Information
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your current academic details
          </p>

        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

          <ProfileItem
            icon={GraduationCap}
            label="Department"
            value={student.department}
          />

          <ProfileItem
            icon={CalendarDays}
            label="Academic Year"
            value="2026 - 2027"
          />

          <ProfileItem
            icon={GraduationCap}
            label="Program"
            value="Master of Computer Applications"
          />

          <ProfileItem
            icon={Hash}
            label="Current Year"
            value={student.year}
          />

          <ProfileItem
            icon={User}
            label="Division"
            value={`Division ${student.division}`}
          />

          <ProfileItem
            icon={Hash}
            label="Attendance"
            value={`${student.attendance}%`}
          />

        </div>

      </Card>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative my-8 w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5 bg-gradient-to-r from-blue-50/70 to-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/30">
                  <User size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Update Profile Information</h3>
                  <p className="text-xs text-slate-500">Update your name, contact phone, and address</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <User size={13} className="text-blue-600" />
                  <span>Full Name</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Phone size={13} className="text-blue-600" />
                  <span>Mobile Phone Number</span>
                </label>
                <input
                  type="tel"
                  placeholder="Enter your mobile number"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <MapPin size={13} className="text-blue-600" />
                  <span>Residential Address / City</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter residential address"
                  value={editForm.address}
                  onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setEditModalOpen(false)}
                  className="font-semibold text-slate-600"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={saving}
                  disabled={saving}
                  icon={Check}
                  className="bg-blue-600 hover:bg-blue-500 font-bold px-5 shadow-lg shadow-blue-600/30 text-white"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}


function ProfileItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-slate-200 p-4">

      <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
        <Icon size={20} />
      </div>

      <div>

        <p className="text-sm text-slate-500">
          {label}
        </p>

        <p className="mt-1 font-semibold text-slate-800">
          {value || "Not available"}
        </p>

      </div>

    </div>
  );
}


export default Profile;