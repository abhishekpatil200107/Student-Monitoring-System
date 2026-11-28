import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { KeyRound, ShieldCheck, Calendar, User, BookOpen, Plus } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";

import { getFaculty } from "../../services/facultyService";
import { getSubjects } from "../../services/subjectService";
import {
  getAttendancePermissions,
  createAttendancePermission,
} from "../../services/attendancePermissionService";

function AttendancePermission() {
  const [faculty, setFaculty] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [permissions, setPermissions] = useState([]);

  const [selectedFaculty, setSelectedFaculty] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [date, setDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [facultyData, subjectData, permissionData] = await Promise.all([
        getFaculty(),
        getSubjects(),
        getAttendancePermissions(),
      ]);

      setFaculty(Array.isArray(facultyData) ? facultyData : facultyData.results || []);
      setSubjects(Array.isArray(subjectData) ? subjectData : subjectData.results || []);
      setPermissions(Array.isArray(permissionData) ? permissionData : permissionData.results || []);
    } catch (error) {
      console.error("PERMISSION DATA ERROR:", error.response?.data || error);
      toast.error("Failed to load permission data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const facultySubjects = subjects.filter((subject) => {
    if (!selectedFaculty) return false;
    return String(subject.faculty) === String(selectedFaculty);
  });

  const handleGrantPermission = async () => {
    if (!selectedFaculty || !selectedSubject || !date) {
      toast.error("Please select faculty, subject, and date.");
      return;
    }

    try {
      setSaving(true);
      await createAttendancePermission({
        faculty: Number(selectedFaculty),
        subject: Number(selectedSubject),
        date: date,
      });

      toast.success("Attendance permission granted successfully.");
      setSelectedSubject("");
      setDate("");
      await loadData();
    } catch (error) {
      console.error("GRANT PERMISSION ERROR:", error.response?.data || error);
      toast.error(
        error.response?.data?.message || "Failed to grant permission."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-400">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        <p className="mt-3 text-sm">Loading attendance permissions...</p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
          <KeyRound size={13} />
          <span>Access Control</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Attendance Permissions
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Grant time-window overrides to faculty for retroactive attendance marking.
        </p>
      </div>

      {/* Grant Permission Form Card */}
      <Card
        title="Grant Attendance Permission"
        subtitle="Select a faculty member, assigned subject, and backdated session date."
        className="!p-6"
      >
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {/* Faculty Select */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Faculty Member
            </label>
            <select
              value={selectedFaculty}
              onChange={(e) => {
                setSelectedFaculty(e.target.value);
                setSelectedSubject("");
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            >
              <option value="">Select Faculty</option>
              {faculty.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {/* Subject Select */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Assigned Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              disabled={!selectedFaculty}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              <option value="">
                {selectedFaculty ? "Select Subject" : "Select Faculty first"}
              </option>
              {(facultySubjects.length > 0 ? facultySubjects : subjects).map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} - {sub.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Missed Session Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button
            variant="primary"
            icon={Plus}
            loading={saving}
            onClick={handleGrantPermission}
            className="shadow-sm font-semibold"
          >
            Grant Permission
          </Button>
        </div>
      </Card>

      {/* Existing Permissions Table Card */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-slate-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Granted Permissions Log
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Active and archived attendance permission authorizations.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
              {permissions.length} Records
            </span>
          </div>
        </div>

        {permissions.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <ShieldCheck size={36} className="mx-auto text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-600">No active permissions</p>
            <p className="mt-0.5 text-xs text-slate-400">
              No retroactive permissions currently authorized.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-premium w-full">
              <thead>
                <tr>
                  <th>Faculty</th>
                  <th>Subject</th>
                  <th>Target Date</th>
                  <th>Authorized By</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {permissions.map((perm) => (
                  <tr key={perm.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <User size={14} className="text-slate-400" />
                        <span className="font-bold text-slate-800">{perm.faculty_name}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <BookOpen size={14} className="text-indigo-500" />
                        <div>
                          <p className="font-bold text-slate-800">{perm.subject_name}</p>
                          <p className="text-xs text-slate-400">{perm.subject_code}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Calendar size={13} className="text-slate-400" />
                        <span>{perm.date}</span>
                      </div>
                    </td>
                    <td>
                      <span className="text-xs font-semibold text-slate-600">
                        {perm.granted_by_name || "Administrator"}
                      </span>
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-100">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        <span>Granted</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default AttendancePermission;
