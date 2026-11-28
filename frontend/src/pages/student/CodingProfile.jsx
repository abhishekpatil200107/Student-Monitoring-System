import React, { useEffect, useState } from "react";
import {
  Code2,
  Globe,
  ExternalLink,
  Save,
  CheckCircle2,
  Sparkles,
  Award,
  Terminal,
  GitBranch,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { getCodingProfiles, createCodingProfile, updateCodingProfile } from "../../services/codingService";
import { toast } from "react-hot-toast";

function StudentCodingProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    leetcode_url: "",
    hackerrank_url: "",
    codechef_url: "",
    geeksforgeeks_url: "",
    github_url: "",
    other_url: "",
    other_platform: "",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const profiles = await getCodingProfiles();
      const myProf = Array.isArray(profiles) ? profiles[0] : profiles;
      if (myProf) {
        setProfile(myProf);
        setForm({
          leetcode_url: myProf.leetcode_url || "",
          hackerrank_url: myProf.hackerrank_url || "",
          codechef_url: myProf.codechef_url || "",
          geeksforgeeks_url: myProf.geeksforgeeks_url || "",
          github_url: myProf.github_url || "",
          other_url: myProf.other_url || "",
          other_platform: myProf.other_platform || "",
        });
      }
    } catch (err) {
      console.error("Failed to load coding profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (profile?.id) {
        await updateCodingProfile(profile.id, form);
      } else {
        const created = await createCodingProfile(form);
        setProfile(created);
      }
      toast.success("Coding profiles updated successfully!");
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Failed to save coding profile.");
    } finally {
      setSaving(false);
    }
  };

  const platforms = [
    {
      name: "LeetCode",
      key: "leetcode_url",
      placeholder: "https://leetcode.com/username",
      color: "from-amber-500 to-orange-500",
      desc: "Algorithms & Data Structures",
    },
    {
      name: "GitHub",
      key: "github_url",
      placeholder: "https://github.com/username",
      color: "from-slate-700 to-slate-900",
      desc: "Open Source Repositories & Commits",
    },
    {
      name: "HackerRank",
      key: "hackerrank_url",
      placeholder: "https://www.hackerrank.com/profile/username",
      color: "from-emerald-600 to-teal-700",
      desc: "Domain Certifications & Badges",
    },
    {
      name: "CodeChef",
      key: "codechef_url",
      placeholder: "https://www.codechef.com/users/username",
      color: "from-amber-700 to-yellow-800",
      desc: "Competitive Programming Rating",
    },
    {
      name: "GeeksforGeeks",
      key: "geeksforgeeks_url",
      placeholder: "https://auth.geeksforgeeks.org/user/username",
      color: "from-green-600 to-emerald-700",
      desc: "Coding Practice & POTD Solved",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 border border-violet-100">
            <Terminal size={13} />
            <span>Developer Portfolio</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Coding Profiles & Practice
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Link your competitive programming handles and developer repositories for faculty review.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Save}
          loading={saving}
          onClick={handleSave}
          className="self-start sm:self-auto font-semibold shadow-sm"
        >
          Save Profiles
        </Button>
      </div>

      {/* Main Profile Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Fields */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <h2 className="text-base font-bold text-slate-800 mb-4 pb-2 border-b border-slate-100">
              Competitive Programming & Git Handles
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              {platforms.map((p) => (
                <div key={p.key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      {p.name} Profile
                    </label>
                    {form[p.key] && (
                      <a
                        href={form[p.key]}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition"
                      >
                        <span>Open Link</span>
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    name={p.key}
                    placeholder={p.placeholder}
                    value={form[p.key]}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 px-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                  />
                  <span className="text-[11px] text-slate-400 block">{p.desc}</span>
                </div>
              ))}

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <Button variant="primary" size="sm" type="submit" loading={saving} icon={Save}>
                  Update Coding Profiles
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right Column: Profile Cards Preview */}
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-bold text-slate-800 mb-3">Linked Platforms</h3>
            <div className="space-y-2.5">
              {platforms.map((p) => {
                const linked = Boolean(form[p.key]?.trim());
                return (
                  <div
                    key={p.name}
                    className={`flex items-center justify-between p-3 rounded-xl border transition ${
                      linked
                        ? "border-emerald-200 bg-emerald-50/50"
                        : "border-slate-100 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`h-8 w-8 rounded-lg bg-gradient-to-tr ${p.color} text-white flex items-center justify-center font-bold text-xs`}>
                        {p.name.charAt(0)}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">{p.name}</span>
                        <span className="text-[10px] text-slate-500">
                          {linked ? "Connected" : "Not connected"}
                        </span>
                      </div>
                    </div>

                    {linked ? (
                      <CheckCircle2 size={16} className="text-emerald-600" />
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400">Add URL</span>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default StudentCodingProfile;
