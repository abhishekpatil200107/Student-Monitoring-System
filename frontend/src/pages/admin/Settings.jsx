import { useState } from "react";
import {
  Settings as SettingsIcon,
  Building,
  Bell,
  Shield,
  Sliders,
  Save,
  CheckCircle,
  Database,
  Moon,
  Sun,
  Globe,
  Clock,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const [saving, setSaving] = useState(false);

  // Settings form states
  const [generalSettings, setGeneralSettings] = useState({
    institutionName: "National Engineering Institute",
    academicYear: "2026 - 2027",
    activeSemester: "Even Semester",
    attendanceThreshold: "75",
    timeZone: "Asia/Kolkata (GMT+5:30)",
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailAlerts: true,
    lowAttendanceWarning: true,
    newRegistrationReview: true,
    dailySummaryDigest: false,
    lectureSyncNotifications: true,
  });

  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    sessionTimeout: "60",
    allowQrAttendance: true,
    allowCrDelegation: true,
  });

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("System settings updated successfully!");
    }, 600);
  };

  const tabs = [
    { id: "general", label: "General & Academic", icon: Building },
    { id: "notifications", label: "Notifications & Alerts", icon: Bell },
    { id: "security", label: "Security & Privileges", icon: Shield },
  ];

  return (
    <div className="space-y-7">
      {/* Page Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            <Sliders size={13} />
            <span>System Configuration</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Settings & Preferences
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure institutional policies, attendance thresholds, notifications, and security protocols.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          icon={Save}
          loading={saving}
          onClick={handleSave}
          className="self-start sm:self-auto shadow-sm font-semibold"
        >
          Save Changes
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* General Settings Tab */}
      {activeTab === "general" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title="Institute Profile" subtitle="Basic college identification and academic calendar.">
            <div className="space-y-4 mt-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Institution / College Name
                </label>
                <input
                  type="text"
                  value={generalSettings.institutionName}
                  onChange={(e) =>
                    setGeneralSettings({ ...generalSettings, institutionName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={generalSettings.academicYear}
                    onChange={(e) =>
                      setGeneralSettings({ ...generalSettings, academicYear: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Current Term
                  </label>
                  <select
                    value={generalSettings.activeSemester}
                    onChange={(e) =>
                      setGeneralSettings({ ...generalSettings, activeSemester: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                  >
                    <option value="Odd Semester">Odd Semester (1, 3, 5, 7)</option>
                    <option value="Even Semester">Even Semester (2, 4, 6, 8)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  System Timezone
                </label>
                <div className="relative">
                  <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    readOnly
                    value={generalSettings.timeZone}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 pl-10 pr-3 py-3 text-sm text-slate-600"
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card title="Attendance Criteria" subtitle="Threshold rules and default warning parameters.">
            <div className="space-y-5 mt-2">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Minimum Attendance Requirement
                  </label>
                  <span className="text-sm font-extrabold text-indigo-700">
                    {generalSettings.attendanceThreshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="90"
                  step="5"
                  value={generalSettings.attendanceThreshold}
                  onChange={(e) =>
                    setGeneralSettings({ ...generalSettings, attendanceThreshold: e.target.value })
                  }
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Students below this percentage will be flagged automatically with warning badges in reports.
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-4 border border-amber-200/80">
                <h4 className="text-xs font-bold text-amber-800">Automatic Eligibility Rule</h4>
                <p className="text-xs text-amber-700 mt-1">
                  Students maintaining above {generalSettings.attendanceThreshold}% attendance are marked eligible for semester examination hall tickets.
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <Card title="Alert Channels & Subscriptions" subtitle="Configure email and in-app alert triggers.">
          <div className="divide-y divide-slate-100">
            {[
              {
                id: "emailAlerts",
                title: "Email Notifications",
                desc: "Send automated notifications to faculty and students for lecture schedules.",
              },
              {
                id: "lowAttendanceWarning",
                title: "Low Attendance Automated Alerts",
                desc: "Trigger email and system alerts when student attendance falls below criteria.",
              },
              {
                id: "newRegistrationReview",
                title: "Student Registration Alerts",
                desc: "Notify faculty when students submit new portal account registration requests.",
              },
              {
                id: "lectureSyncNotifications",
                title: "Live Classroom Activity Alerts",
                desc: "Broadcast classroom lecture start and completion messages.",
              },
            ].map((item) => (
              <div key={item.id} className="flex items-center justify-between py-4 first:pt-2 last:pb-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{item.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationSettings[item.id]}
                    onChange={(e) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        [item.id]: e.target.checked,
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Security Tab */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title="Authentication Controls" subtitle="Session policies and sign-in protection.">
            <div className="space-y-4 mt-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Session Timeout (Minutes)
                </label>
                <select
                  value={securitySettings.sessionTimeout}
                  onChange={(e) =>
                    setSecuritySettings({ ...securitySettings, sessionTimeout: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                >
                  <option value="30">30 Minutes</option>
                  <option value="60">60 Minutes (Recommended)</option>
                  <option value="120">2 Hours</option>
                  <option value="480">8 Hours</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Two-Factor Authentication</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Require OTP confirmation for administrator accounts.</p>
                </div>
                <input
                  type="checkbox"
                  checked={securitySettings.twoFactorAuth}
                  onChange={(e) =>
                    setSecuritySettings({ ...securitySettings, twoFactorAuth: e.target.checked })
                  }
                  className="h-5 w-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          </Card>

          <Card title="Attendance Protocols" subtitle="Allowed attendance submission mechanisms.">
            <div className="space-y-4 mt-2">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Dynamic QR-Code Attendance</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Allow faculty to generate timed QR codes for mobile scans.</p>
                </div>
                <input
                  type="checkbox"
                  checked={securitySettings.allowQrAttendance}
                  onChange={(e) =>
                    setSecuritySettings({ ...securitySettings, allowQrAttendance: e.target.checked })
                  }
                  className="h-5 w-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Class Representative (CR) Delegation</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Allow faculty to delegate attendance marking to assigned CRs.</p>
                </div>
                <input
                  type="checkbox"
                  checked={securitySettings.allowCrDelegation}
                  onChange={(e) =>
                    setSecuritySettings({ ...securitySettings, allowCrDelegation: e.target.checked })
                  }
                  className="h-5 w-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default Settings;
