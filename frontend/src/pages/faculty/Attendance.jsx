import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import Card from "../../components/ui/Card";

import {
  getFacultyAttendanceStudents,
  markFacultyAttendance,
  getMyAttendancePermissions,
} from "../../services/facultyService";

import { getMySubjects } from "../../services/subjectService";

import {
  createCRAttendanceAccess,
  resendCRAttendanceAccess,
  createFacultyQRAttendance,
  getQRAttendanceSession,
  completeQRAttendance,
  toggleOffLecture,
} from "../../services/attendanceService";

import FacultyAttendanceAnalysis from "../../components/faculty/FacultyAttendanceAnalysis";

import {
  CheckCheck,
  XCircle,
  Download,
  Search,
  Users,
  UserCheck,
  UserX,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Clock,
  ShieldCheck,
  QrCode,
  Sparkles,
  Check,
  X,
  AlertCircle,
  Calendar,
  ClipboardCheck,
  CalendarCheck,
  RefreshCw,
} from "lucide-react";

// =====================================================
// Date Helpers
// =====================================================

const getLocalDate = () => {
  const today = new Date();

  const year = today.getFullYear();

  const month = String(
    today.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    today.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (dateObject) => {
  const year = dateObject.getFullYear();

  const month = String(
    dateObject.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    dateObject.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const parseDate = (dateString) => {
  if (!dateString) return null;

  const [
    year,
    month,
    day,
  ] = dateString.split("-").map(Number);

  return new Date(
    year,
    month - 1,
    day
  );
};

// =====================================================
// Get Browser Location
// Used for CR Attendance Access
// =====================================================

const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(
        new Error(
          "Geolocation is not supported by this browser."
        )
      );

      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        let message =
          "Unable to get your location.";

        if (error.code === 1) {
          message =
            "Location permission was denied. Please allow location access.";
        }

        if (error.code === 2) {
          message =
            "Your location is currently unavailable.";
        }

        if (error.code === 3) {
          message =
            "Location request timed out.";
        }

        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  });
};

// =====================================================
// Attendance Page
// =====================================================

function Attendance({ defaultTab = "register" }) {
  // ===================================================
  // Subjects
  // ===================================================

  const [subjects, setSubjects] =
    useState([]);

  const [selectedSubject, setSelectedSubject] =
    useState("");

  // ===================================================
  // Students
  // ===================================================

  const [students, setStudents] =
    useState([]);

  const [attendance, setAttendance] =
    useState({});

  const [studentSearch, setStudentSearch] =
    useState("");

  // Holiday and Off Lecture states
  const [isCollegeHoliday, setIsCollegeHoliday] = useState(false);
  const [holidayName, setHolidayName] = useState("");
  const [isOffLecture, setIsOffLecture] = useState(false);
  const [offLectureReason, setOffLectureReason] = useState("");
  const [togglingOffLecture, setTogglingOffLecture] = useState(false);

  // Toggle Off Lecture
  const handleToggleOffLecture = async () => {
    if (!selectedSubject) {
      toast.error("Please select a subject first.");
      return;
    }
    let reason = "";
    if (!isOffLecture) {
      const input = window.prompt(
        "Reason for marking Off Lecture (optional):",
        "Lecture not conducted / Faculty on leave"
      );
      if (input === null) return;
      reason = input.trim();
    }
    try {
      setTogglingOffLecture(true);
      const res = await toggleOffLecture({
        subject: selectedSubject,
        date,
        reason,
      });
      toast.success(res.message || "Updated off lecture status.");
      setIsOffLecture(Boolean(res.is_off_lecture));
      setOffLectureReason(res.reason || "");
      await loadStudents();
    } catch (err) {
      console.error("Toggle off lecture error:", err);
      toast.error(err.response?.data?.message || "Failed to update off lecture.");
    } finally {
      setTogglingOffLecture(false);
    }
  };

  // Batch actions
  const handleMarkAll = (status) => {
    if (!students || students.length === 0) return;
    const updated = {};
    students.forEach((s) => {
      updated[s.student] = status;
    });
    setAttendance((prev) => ({ ...prev, ...updated }));
    toast.success(`Marked all ${students.length} students as ${status}`);
  };

  // Export Attendance CSV
  const handleExportCSV = () => {
    if (!students || students.length === 0) {
      toast.error("No student records available to export.");
      return;
    }

    const currentSubObj = subjects.find(
      (s) => String(s.id) === String(selectedSubject)
    );
    const subName = currentSubObj ? currentSubObj.name : "Subject";
    const headers = ["Roll No", "Student Name", "Department", "Subject", "Date", "Status"];

    const rows = students.map((s) => {
      const status = attendance[s.student] || "Present";
      return [
        `"${s.roll_no || ""}"`,
        `"${s.name || ""}"`,
        `"${s.department || ""}"`,
        `"${subName}"`,
        `"${date}"`,
        `"${status}"`,
      ].join(",");
    });

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Attendance_${subName.replace(/\s+/g, "_")}_${date}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Attendance roster exported successfully!");
  };

  // Filtered students by search query
  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return students;
    const term = studentSearch.toLowerCase().trim();
    return students.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(term) ||
        (s.roll_no || "").toLowerCase().includes(term)
    );
  }, [students, studentSearch]);

  // Real-time attendance summary counts
  const attendanceStats = useMemo(() => {
    const total = students.length;
    let present = 0;
    let absent = 0;
    students.forEach((s) => {
      const st = attendance[s.student] || "Present";
      if (st === "Present") present++;
      else absent++;
    });
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, pct };
  }, [students, attendance]);

  // ===================================================
  // Permissions
  // ===================================================

  const [permissions, setPermissions] =
    useState([]);

  const [markedDates, setMarkedDates] =
    useState({});

  // ===================================================
  // Date
  // ===================================================

  const [date, setDate] =
    useState(getLocalDate());

  // ===================================================
  // Loading
  // ===================================================

  const [loadingSubjects, setLoadingSubjects] =
    useState(true);

  const [loadingStudents, setLoadingStudents] =
    useState(false);

  const [loadingPermissions, setLoadingPermissions] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  // ===================================================
  // CR Attendance
  // ===================================================

  const [crModalOpen, setCrModalOpen] =
    useState(false);

  const [crGenerating, setCrGenerating] =
    useState(false);

  const [crAccess, setCrAccess] =
    useState(null);

  const [crCopied, setCrCopied] =
    useState(false);

  const [crResending, setCrResending] =
    useState(false);

  const [crStudent, setCrStudent] =
    useState("");

  // ===================================================
  // Faculty QR Attendance
  // ===================================================

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => {
    return searchParams.get("tab") || defaultTab || "register";
  });

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabSwitch = (tabId) => {
    setActiveTab(tabId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tabId);
      return next;
    });
  };
  const [qrModalOpen, setQrModalOpen] =
    useState(false);

  const [qrGenerating, setQrGenerating] =
    useState(false);

  const [qrLoading, setQrLoading] =
    useState(false);

  const [qrSession, setQrSession] =
    useState(null);

  const [projectorMode, setProjectorMode] =
    useState(false);

  const [soundEnabled, setSoundEnabled] =
    useState(true);

  const [qrSecondsLeft, setQrSecondsLeft] =
    useState(15);

  const [recentlyScannedStudent, setRecentlyScannedStudent] =
    useState(null);

  const prevScannedIdsRef =
    useRef(new Set());

  const autoLaunchedQrRef =
    useRef(false);

  const qrPollRef =
    useRef(null);

  const playScanChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // AudioContext may be blocked before interaction
    }
  };

  // ===================================================
  // Calendar
  // ===================================================

  const [calendarOpen, setCalendarOpen] =
    useState(false);

  const [calendarMonth, setCalendarMonth] =
    useState(() => {
      const today = new Date();

      return new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      );
    });

  const calendarRef =
    useRef(null);

  // ===================================================
  // Permission Helpers
  // ===================================================

  const getPermissionSubjectId = (
    permission
  ) => {
    if (
      permission?.subject &&
      typeof permission.subject === "object"
    ) {
      return permission.subject.id;
    }

    return (
      permission?.subject ||
      permission?.subject_id
    );
  };

  const getPermissionDate = (
    permission
  ) => {
    if (!permission?.date) {
      return "";
    }

    return String(
      permission.date
    ).slice(0, 10);
  };

  const getPermissionKey = (
    subjectId,
    permissionDate
  ) => {
    return `${subjectId}_${permissionDate}`;
  };

  // ===================================================
  // Today
  // ===================================================

  const getTodayDate = () => {
    return parseDate(
      getLocalDate()
    );
  };

  // ===================================================
  // Normal 3-Day Window
  // ===================================================

  const isWithinNormalWindow = (
    selectedDate
  ) => {
    if (!selectedDate) {
      return false;
    }

    const today =
      getTodayDate();

    const selected =
      parseDate(selectedDate);

    const oldestAllowed =
      new Date(today);

    oldestAllowed.setDate(
      oldestAllowed.getDate() - 3
    );

    return (
      selected >= oldestAllowed &&
      selected <= today
    );
  };

  // ===================================================
  // Admin Permission
  // ===================================================

  const hasPermissionForDate = (
    selectedDate
  ) => {
    if (
      !selectedSubject ||
      !selectedDate
    ) {
      return false;
    }

    const permissionKey =
      getPermissionKey(
        selectedSubject,
        selectedDate
      );

    if (
      markedDates[permissionKey]
    ) {
      return false;
    }

    return permissions.some(
      (permission) => {
        const permissionSubjectId =
          getPermissionSubjectId(
            permission
          );

        const permissionDate =
          getPermissionDate(
            permission
          );

        return (
          String(permissionSubjectId) ===
          String(selectedSubject) &&
          permissionDate ===
          selectedDate
        );
      }
    );
  };

  // ===================================================
  // Date Allowed
  // ===================================================

  const isDateAllowed = (
    selectedDate = date
  ) => {
    if (
      !selectedDate ||
      !selectedSubject
    ) {
      return false;
    }

    const today =
      getTodayDate();

    const selected =
      parseDate(selectedDate);

    if (selected > today) {
      return false;
    }

    if (
      isWithinNormalWindow(
        selectedDate
      )
    ) {
      return true;
    }

    return hasPermissionForDate(
      selectedDate
    );
  };

  // ===================================================
  // Calendar
  // ===================================================

  const allowedCalendarDates =
    useMemo(() => {
      const dates = [];

      const today =
        getTodayDate();

      for (
        let i = 0;
        i <= 3;
        i++
      ) {
        const current =
          new Date(today);

        current.setDate(
          current.getDate() - i
        );

        dates.push(
          formatDate(current)
        );
      }

      permissions.forEach(
        (permission) => {
          const subjectId =
            getPermissionSubjectId(
              permission
            );

          const permissionDate =
            getPermissionDate(
              permission
            );

          if (
            String(subjectId) ===
            String(selectedSubject) &&
            permissionDate &&
            !markedDates[
            getPermissionKey(
              subjectId,
              permissionDate
            )
            ]
          ) {
            dates.push(
              permissionDate
            );
          }
        }
      );

      return [
        ...new Set(dates),
      ];
    }, [
      permissions,
      selectedSubject,
      markedDates,
    ]);

  const isCalendarDateAllowed = (
    dateString
  ) => {
    if (
      !selectedSubject ||
      !dateString
    ) {
      return false;
    }

    return allowedCalendarDates.includes(
      dateString
    );
  };

  // ===================================================
  // Calendar Month
  // ===================================================

  const calendarYear =
    calendarMonth.getFullYear();

  const calendarMonthIndex =
    calendarMonth.getMonth();

  const firstDayOfMonth =
    new Date(
      calendarYear,
      calendarMonthIndex,
      1
    );

  const lastDayOfMonth =
    new Date(
      calendarYear,
      calendarMonthIndex + 1,
      0
    );

  const firstWeekday =
    firstDayOfMonth.getDay();

  const daysInMonth =
    lastDayOfMonth.getDate();

  const calendarDays = [];

  for (
    let i = 0;
    i < firstWeekday;
    i++
  ) {
    calendarDays.push(null);
  }

  for (
    let day = 1;
    day <= daysInMonth;
    day++
  ) {
    calendarDays.push(
      new Date(
        calendarYear,
        calendarMonthIndex,
        day
      )
    );
  }

  const monthName =
    calendarMonth.toLocaleDateString(
      "en-US",
      {
        month: "long",
        year: "numeric",
      }
    );

  // ===================================================
  // Calendar Controls
  // ===================================================

  const openCalendar = () => {
    const selectedDate =
      parseDate(date);

    if (selectedDate) {
      setCalendarMonth(
        new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          1
        )
      );
    }

    setCalendarOpen(true);
  };

  const closeCalendar = () => {
    setCalendarOpen(false);
  };

  const handleCalendarDateSelect = (
    selectedDate
  ) => {
    const selectedDateString =
      formatDate(selectedDate);

    if (
      !isCalendarDateAllowed(
        selectedDateString
      )
    ) {
      return;
    }

    setDate(
      selectedDateString
    );

    setCalendarOpen(false);
  };

  const goToPreviousMonth = () => {
    setCalendarMonth(
      new Date(
        calendarYear,
        calendarMonthIndex - 1,
        1
      )
    );
  };

  const goToNextMonth = () => {
    setCalendarMonth(
      new Date(
        calendarYear,
        calendarMonthIndex + 1,
        1
      )
    );
  };

  // ===================================================
  // Outside Calendar Click
  // ===================================================

  useEffect(() => {
    const handleClickOutside = (
      event
    ) => {
      if (
        calendarRef.current &&
        !calendarRef.current.contains(
          event.target
        )
      ) {
        setCalendarOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // ===================================================
  // Unused Permissions
  // ===================================================

  const unusedPermissions =
    useMemo(() => {
      return permissions.filter(
        (permission) => {
          const subjectId =
            getPermissionSubjectId(
              permission
            );

          const permissionDate =
            getPermissionDate(
              permission
            );

          const key =
            getPermissionKey(
              subjectId,
              permissionDate
            );

          return !markedDates[key];
        }
      );
    }, [
      permissions,
      markedDates,
    ]);

  // ===================================================
  // Load Subjects
  // ===================================================

  const loadSubjects =
    async () => {
      try {
        setLoadingSubjects(true);

        const data =
          await getMySubjects();

        console.log(
          "FACULTY SUBJECTS:",
          data
        );

        const subjectData =
          Array.isArray(data)
            ? data
            : data.results || [];

        setSubjects(
          subjectData
        );

        if (
          subjectData.length > 0
        ) {
          const paramSubjectId = searchParams.get("subject");
          const savedSubjectId = localStorage.getItem("sms_faculty_active_subject_id");
          const paramExists = paramSubjectId && subjectData.some((s) => String(s.id) === String(paramSubjectId));
          const savedExists = savedSubjectId && subjectData.some((s) => String(s.id) === String(savedSubjectId));
          const targetId = paramExists ? String(paramSubjectId) : (savedExists ? String(savedSubjectId) : String(subjectData[0].id));
          setSelectedSubject(targetId);
          localStorage.setItem("sms_faculty_active_subject_id", targetId);

          if ((searchParams.get("launchQr") === "1" || searchParams.get("launchQr") === "true") && !autoLaunchedQrRef.current) {
            autoLaunchedQrRef.current = true;
            setTimeout(() => {
              handleCreateFacultyQR(targetId);
            }, 350);
          }
        }
      } catch (error) {
        console.error(
          "FACULTY SUBJECTS ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          "Failed to load subjects."
        );
      } finally {
        setLoadingSubjects(false);
      }
    };

  // ===================================================
  // Load Permissions
  // ===================================================

  const loadPermissions =
    async () => {
      try {
        setLoadingPermissions(
          true
        );

        const data =
          await getMyAttendancePermissions();

        console.log(
          "FACULTY ATTENDANCE PERMISSIONS:",
          data
        );

        const permissionData =
          Array.isArray(data)
            ? data
            : data.results || [];

        setPermissions(
          permissionData
        );
      } catch (error) {
        console.error(
          "PERMISSIONS ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          "Failed to load attendance permissions."
        );
      } finally {
        setLoadingPermissions(
          false
        );
      }
    };

  // ===================================================
  // Initial Load
  // ===================================================

  useEffect(() => {
    loadSubjects();
    loadPermissions();
  }, []);

  // ===================================================
  // Load Students
  // ===================================================

  const loadStudents =
    async () => {
      if (!selectedSubject || selectedSubject === "undefined" || selectedSubject === "null") {
        setStudents([]);
        setAttendance({});
        return;
      }

      try {
        setLoadingStudents(true);

        const data =
          await getFacultyAttendanceStudents(
            selectedSubject,
            date
          );

        console.log(
          "FACULTY ATTENDANCE STUDENTS:",
          data
        );

        const studentData =
          Array.isArray(data)
            ? data
            : data.students || [];

        setIsCollegeHoliday(Boolean(data?.is_college_holiday));
        setHolidayName(data?.holiday_name || "");
        setIsOffLecture(Boolean(data?.is_off_lecture));
        setOffLectureReason(data?.off_lecture_reason || "");

        setStudents(
          studentData
        );

        const initialAttendance =
          {};

        let attendanceAlreadyMarked =
          false;

        studentData.forEach(
          (student) => {
            if (
              student.status
            ) {
              attendanceAlreadyMarked =
                true;

              initialAttendance[
                student.student
              ] =
                student.status;
            } else {
              initialAttendance[
                student.student
              ] =
                "Present";
            }
          }
        );

        setAttendance(
          initialAttendance
        );

        if (
          attendanceAlreadyMarked &&
          studentData.length > 0
        ) {
          const key =
            getPermissionKey(
              selectedSubject,
              date
            );

          setMarkedDates(
            (previous) => ({
              ...previous,
              [key]: true,
            })
          );
        }
      } catch (error) {
        console.error(
          "FACULTY ATTENDANCE STUDENTS ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          "Failed to load students."
        );

        setStudents([]);
        setAttendance({});
      } finally {
        setLoadingStudents(
          false
        );
      }
    };

  // ===================================================
  // Reload Students
  // ===================================================

  useEffect(() => {
    if (
      selectedSubject &&
      date
    ) {
      loadStudents();
    }
  }, [
    selectedSubject,
    date,
  ]);

  // ===================================================
  // Change Attendance
  // ===================================================

  const handleStatusChange = (
    studentId,
    status
  ) => {
    const key =
      getPermissionKey(
        selectedSubject,
        date
      );

    if (
      markedDates[key]
    ) {
      toast.error(
        "Attendance for this date has already been marked."
      );

      return;
    }

    if (
      !isDateAllowed()
    ) {
      toast.error(
        "Attendance is not allowed for this date."
      );

      return;
    }

    setAttendance(
      (previous) => ({
        ...previous,
        [studentId]: status,
      })
    );
  };

  // ===================================================
  // Save Manual Attendance
  // ===================================================

  const handleSaveAttendance =
    async () => {
      if (!selectedSubject) {
        toast.error(
          "Please select a subject."
        );

        return;
      }

      if (!isDateAllowed()) {
        toast.error(
          "Attendance is not allowed for this date."
        );

        return;
      }

      const permissionKey =
        getPermissionKey(
          selectedSubject,
          date
        );

      if (
        markedDates[
        permissionKey
        ]
      ) {
        toast.error(
          "Attendance for this date has already been marked."
        );

        return;
      }

      if (
        students.length === 0
      ) {
        toast.error(
          "No students available."
        );

        return;
      }

      try {
        setSaving(true);

        for (
          const student of students
        ) {
          await markFacultyAttendance({
            student:
              student.student,

            subject:
              Number(
                selectedSubject
              ),

            date,

            status:
              attendance[
              student.student
              ] || "Present",
          });
        }

        setMarkedDates(
          (previous) => ({
            ...previous,
            [permissionKey]: true,
          })
        );

        setPermissions(
          (previous) => {
            return previous.filter(
              (permission) => {
                const permissionSubjectId =
                  getPermissionSubjectId(
                    permission
                  );

                const permissionDate =
                  getPermissionDate(
                    permission
                  );

                return !(
                  String(
                    permissionSubjectId
                  ) ===
                  String(
                    selectedSubject
                  ) &&
                  permissionDate ===
                  date
                );
              }
            );
          }
        );

        toast.success(
          "Attendance marked successfully."
        );

        await loadStudents();
      } catch (error) {
        console.error(
          "SAVE ATTENDANCE ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          "Failed to save attendance."
        );
      } finally {
        setSaving(false);
      }
    };

  // ===================================================
  // Create CR Attendance Access
  // ===================================================

  const handleCreateCRAccess =
    async () => {
      if (!selectedSubject) {
        toast.error(
          "Please select a subject."
        );

        return;
      }

      if (!date) {
        toast.error(
          "Please select an attendance date."
        );

        return;
      }

      if (!crStudent) {
        toast.error(
          "Please select the Class Representative."
        );

        return;
      }

      try {
        setCrGenerating(true);

        toast.loading(
          "Getting your location...",
          {
            id: "cr-location",
          }
        );

        const location =
          await getCurrentLocation();

        toast.dismiss(
          "cr-location"
        );

        const data =
          await createCRAttendanceAccess({
            subject:
              Number(
                selectedSubject
              ),

            date,

            cr_student:
              Number(crStudent),

            latitude:
              location.latitude,

            longitude:
              location.longitude,
          });

        console.log(
          "CR ATTENDANCE ACCESS:",
          data
        );

        setCrAccess(
          data.access
        );

        setCrModalOpen(false);

        toast.success(
          data.message ||
          "CR attendance access created successfully."
        );
      } catch (error) {
        toast.dismiss(
          "cr-location"
        );

        console.error(
          "CREATE CR ACCESS ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          error.message ||
          "Failed to create CR attendance access."
        );
      } finally {
        setCrGenerating(false);
      }
    };

  // ===================================================
  // Copy CR Link
  // ===================================================

  const handleCopyCRLink =
    async () => {
      if (!crAccess?.token) {
        return;
      }

      const link =
        `${window.location.origin}/cr-attendance/${crAccess.token}`;

      try {
        await navigator.clipboard.writeText(
          link
        );

        setCrCopied(true);

        toast.success(
          "CR attendance link copied."
        );

        setTimeout(() => {
          setCrCopied(false);
        }, 2000);
      } catch (error) {
        console.error(
          "COPY CR LINK ERROR:",
          error
        );

        toast.error(
          "Failed to copy the CR attendance link."
        );
      }
    };

  // ===================================================
  // Resend CR Access
  // ===================================================

  const handleResendCRAccess =
    async () => {
      if (!crAccess?.id) {
        return;
      }

      try {
        setCrResending(true);

        const data =
          await resendCRAttendanceAccess(
            crAccess.id
          );

        console.log(
          "CR ACCESS RESENT:",
          data
        );

        setCrAccess(
          data.access
        );

        setCrCopied(false);

        toast.success(
          data.message ||
          "CR attendance access resent successfully."
        );
      } catch (error) {
        console.error(
          "RESEND CR ACCESS ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          "Failed to resend CR attendance access."
        );
      } finally {
        setCrResending(false);
      }
    };

  // ===================================================
  // Create Faculty QR Session
  // IMPORTANT:
  // Faculty GPS is NOT requested here.
  // Backend should use the configured college location.
  // ===================================================

  const handleCreateFacultyQR =
    async (overrideSubjectId = null) => {
      // Guard against React SyntheticEvent when invoked via onClick={handleCreateFacultyQR}
      const rawSubj =
        overrideSubjectId && typeof overrideSubjectId !== "object"
          ? overrideSubjectId
          : selectedSubject;

      const targetSubjectId = Number(rawSubj);

      if (!targetSubjectId || isNaN(targetSubjectId)) {
        toast.error(
          "Please select a subject."
        );

        return;
      }

      const attendanceDate = date || getLocalDate();

      if (!attendanceDate) {
        toast.error(
          "Please select an attendance date."
        );

        return;
      }

      if (!isDateAllowed(attendanceDate)) {
        toast.error(
          "Attendance is not allowed for this date."
        );

        return;
      }

      try {
        setQrGenerating(true);

        const data =
          await createFacultyQRAttendance({
            subject: targetSubjectId,
            date: attendanceDate,
            force_new: true,
          });

        console.log(
          "FACULTY QR SESSION:",
          data
        );

        setQrSession(
          data
        );

        setQrModalOpen(true);

        toast.success(
          data.message ||
          "QR attendance session created."
        );
      } catch (error) {
        console.error(
          "CREATE FACULTY QR ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          error.message ||
          "Failed to create QR attendance session."
        );
      } finally {
        setQrGenerating(false);
      }
    };

  // ===================================================
  // Refresh QR Session
  // ===================================================

  const refreshQRSession =
    async (
      showLoader = true
    ) => {
      if (
        !qrSession?.access?.id
      ) {
        return;
      }

      try {
        if (showLoader) {
          setQrLoading(true);
        }

        const data =
          await getQRAttendanceSession(
            qrSession.access.id
          );

        setQrSession(
          data
        );
      } catch (error) {
        console.error(
          "REFRESH QR SESSION ERROR:",
          error.response?.data ||
          error
        );

        if (
          error.response?.status ===
          410
        ) {
          toast.error(
            "This QR attendance session has expired."
          );
        }
      } finally {
        setQrLoading(false);
      }
    };

  // ===================================================
  // QR Polling
  // ===================================================

  useEffect(() => {
    if (
      !qrModalOpen ||
      !qrSession?.access?.id
    ) {
      return;
    }

    if (
      qrPollRef.current
    ) {
      clearInterval(
        qrPollRef.current
      );
    }

    qrPollRef.current =
      setInterval(() => {
        refreshQRSession(false);
      }, 4000);

    return () => {
      if (
        qrPollRef.current
      ) {
        clearInterval(
          qrPollRef.current
        );

        qrPollRef.current =
          null;
      }
    };
  }, [
    qrModalOpen,
    qrSession?.access?.id,
  ]);

  // ===================================================
  // Dynamic 15-Second Token Countdown
  // ===================================================

  useEffect(() => {
    if (!qrModalOpen || !qrSession?.qr?.expires_at) {
      return;
    }

    const updateCountdown = () => {
      const expiresAt = new Date(qrSession.qr.expires_at).getTime();
      const now = Date.now();
      const diffSec = Math.max(0, Math.ceil((expiresAt - now) / 1000));
      setQrSecondsLeft(diffSec);

      // Auto-trigger seamless rotation refresh when 15s window elapses
      if (diffSec === 0) {
        refreshQRSession(false);
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);

    return () => clearInterval(timer);
  }, [qrModalOpen, qrSession?.qr?.expires_at]);

  // ===================================================
  // Real-Time Attendee Check-In Detection & Sound
  // ===================================================

  useEffect(() => {
    if (!qrModalOpen || !qrSession?.students?.length) {
      return;
    }

    const presentStudents = qrSession.students.filter((s) => Boolean(s.status));
    const newlyScanned = presentStudents.filter(
      (s) => !prevScannedIdsRef.current.has(s.student)
    );

    if (newlyScanned.length > 0 && prevScannedIdsRef.current.size > 0) {
      const latest = newlyScanned[newlyScanned.length - 1];
      setRecentlyScannedStudent(latest);
      if (soundEnabled) {
        playScanChime();
      }
      toast.success(`${latest.name} (${latest.roll_no || "Student"}) checked in!`, {
        icon: "✨",
        duration: 3000,
      });
    }

    prevScannedIdsRef.current = new Set(presentStudents.map((s) => s.student));
  }, [qrModalOpen, qrSession?.students, soundEnabled]);

  // ===================================================
  // Fullscreen / Projector Mode Keyboard Listener
  // ===================================================

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && projectorMode) {
        setProjectorMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [projectorMode]);

  // ===================================================
  // Complete QR Session
  // ===================================================

  const handleCompleteQR =
    async () => {
      if (
        !qrSession?.access?.id
      ) {
        return;
      }

      try {
        setQrLoading(true);

        const data =
          await completeQRAttendance(
            qrSession.access.id
          );

        console.log(
          "QR SESSION COMPLETED:",
          data
        );

        await refreshQRSession(
          false
        );

        toast.success(
          data.message ||
          "Attendance session completed."
        );
      } catch (error) {
        console.error(
          "COMPLETE QR ERROR:",
          error.response?.data ||
          error
        );

        toast.error(
          error.response?.data
            ?.message ||
          "Failed to complete QR session."
        );
      } finally {
        setQrLoading(false);
      }
    };

  // ===================================================
  // QR Data
  // ===================================================

  const qrAccess =
    qrSession?.access;

  const qrData =
    qrSession?.qr;

  const qrToken =
    qrData?.token;

  const qrExpiresAt =
    qrData?.expires_at;

  const qrStudents =
    qrSession?.students || [];

  const qrTotal =
    qrSession?.total_students ??
    qrStudents.length;

  const qrMarkedCount =
    qrStudents.filter(
      (student) =>
        Boolean(student.status)
    ).length;

  const qrCompleted =
    Boolean(
      qrAccess?.completed_at
    ) ||
    qrAccess?.is_active === false ||
    qrSession?.session_completed ===
    true;

  // ===================================================
  // QR Image
  // ===================================================

  const qrImageUrl =
    qrToken
      ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=${encodeURIComponent(
        qrToken
      )}`
      : "";

  // ===================================================
  // Loading Subjects
  // ===================================================

  if (loadingSubjects) {
    return (
      <div className="py-10 text-center text-slate-500">
        Loading subjects...
      </div>
    );
  }

  // ===================================================
  // Current State
  // ===================================================

  const currentDateKey =
    getPermissionKey(
      selectedSubject,
      date
    );

  const attendanceAlreadyMarked =
    markedDates[
    currentDateKey
    ] || false;

  const dateAllowed =
    isDateAllowed();

  // ===================================================
  // Render
  // ===================================================

  return (
    <div className="space-y-6">

      {/* =================================================
          PAGE HEADER & ACTION SHORTCUTS
      ================================================= */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {activeTab === "analysis" ? "Attendance Analysis & Trends" : "Attendance Register"}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {activeTab === "analysis"
              ? "Review detailed subject-wise lecture attendance and overall campus-wide attendance percentage for all assigned students."
              : "Mark attendance for a lecture. Available dates are today, the previous 3 days, and dates approved by Admin."}
          </p>
        </div>

        {activeTab === "register" && (
          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              onClick={() =>
                setCrModalOpen(true)
              }
              className="rounded-lg bg-slate-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Generate CR Access
            </button>

            <button
              type="button"
              onClick={() => handleCreateFacultyQR()}
              disabled={
                qrGenerating ||
                !selectedSubject ||
                !dateAllowed
              }
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {qrGenerating
                ? "Generating..."
                : "Generate QR Attendance"}
            </button>

          </div>
        )}

      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleTabSwitch("register")}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-sm font-bold transition cursor-pointer ${
            activeTab === "register"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
          }`}
        >
          <ClipboardCheck size={16} />
          <span>Attendance Register</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch("analysis")}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-sm font-bold transition cursor-pointer ${
            activeTab === "analysis"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
          }`}
        >
          <CalendarCheck size={16} />
          <span>Attendance Analysis & Trends</span>
        </button>
      </div>

      {activeTab === "analysis" ? (
        <FacultyAttendanceAnalysis initialSubjectId={selectedSubject || searchParams.get("subject") || ""} />
      ) : (
        <>

      {/* =================================================
          SUBJECT + DATE
      ================================================= */}

      <Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

          {/* Subject */}

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Subject
            </label>

            <select
              value={
                selectedSubject
              }
              onChange={(event) => {
                setSelectedSubject(event.target.value);
                localStorage.setItem("sms_faculty_active_subject_id", event.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {subjects.map(
                (subject) => (
                  <option
                    key={subject.id}
                    value={subject.id}
                  >
                    {subject.name}
                    {subject.code
                      ? ` (${subject.code})`
                      : ""}
                  </option>
                )
              )}
            </select>

            {selectedSubject &&
              subjects.find(
                (subject) =>
                  String(
                    subject.id
                  ) ===
                  String(
                    selectedSubject
                  )
              ) && (
                <p className="mt-2 text-xs text-slate-500">
                  {subjects.find(
                    (subject) =>
                      String(
                        subject.id
                      ) ===
                      String(
                        selectedSubject
                      )
                  )?.class_name ||
                    subjects.find(
                      (subject) =>
                        String(
                          subject.id
                        ) ===
                        String(
                          selectedSubject
                        )
                    )?.department}
                </p>
              )}
          </div>

          {/* Date */}

          <div
            className="relative"
            ref={calendarRef}
          >
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Attendance Date
            </label>

            <button
              type="button"
              onClick={
                openCalendar
              }
              className="flex w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-left text-sm hover:border-blue-400"
            >
              <span>
                {parseDate(date)?.toLocaleDateString(
                  "en-US",
                  {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }
                )}
              </span>

              <span className="text-slate-400">
                📅
              </span>
            </button>

            {calendarOpen && (
              <div className="absolute left-0 right-0 z-30 mt-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">

                <div className="mb-4 flex items-center justify-between">

                  <button
                    type="button"
                    onClick={
                      goToPreviousMonth
                    }
                    className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
                  >
                    ←
                  </button>

                  <h3 className="font-semibold text-slate-800">
                    {monthName}
                  </h3>

                  <button
                    type="button"
                    onClick={
                      goToNextMonth
                    }
                    className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
                  >
                    →
                  </button>

                </div>

                <div className="mb-2 grid grid-cols-7 text-center text-xs font-semibold text-slate-400">
                  <span>Sun</span>
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                </div>

                <div className="grid grid-cols-7 gap-1">

                  {calendarDays.map(
                    (
                      calendarDate,
                      index
                    ) => {
                      if (
                        !calendarDate
                      ) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="h-9"
                          />
                        );
                      }

                      const dateString =
                        formatDate(
                          calendarDate
                        );

                      const allowed =
                        isCalendarDateAllowed(
                          dateString
                        );

                      const selected =
                        dateString ===
                        date;

                      return (
                        <button
                          key={
                            dateString
                          }
                          type="button"
                          disabled={
                            !allowed
                          }
                          onClick={() =>
                            handleCalendarDateSelect(
                              calendarDate
                            )
                          }
                          className={`h-9 rounded-lg text-sm ${selected
                              ? "bg-blue-600 text-white"
                              : allowed
                                ? "text-slate-700 hover:bg-blue-50"
                                : "cursor-not-allowed text-slate-300"
                            }`}
                        >
                          {
                            calendarDate.getDate()
                          }
                        </button>
                      );
                    }
                  )}

                </div>

              </div>
            )}

            <p className="mt-2 text-xs text-slate-500">
              Available dates are today, the previous
              3 days, and dates specifically approved
              by Admin.
            </p>

          </div>

        </div>

        {/* Permission information */}

        {unusedPermissions.length >
          0 && (
            <div className="mt-5 rounded-lg bg-blue-50 p-4">
              <p className="text-sm font-semibold text-blue-800">
                Admin Attendance Permissions
              </p>

              <p className="mt-1 text-sm text-blue-700">
                You have{" "}
                {
                  unusedPermissions.length
                }{" "}
                admin-approved attendance date
                {unusedPermissions.length !==
                  1
                  ? "s"
                  : ""}.
              </p>
            </div>
          )}

        {loadingPermissions && (
          <p className="mt-4 text-xs text-slate-400">
            Checking attendance permissions...
          </p>
        )}

      </Card>

      {/* =================================================
          ALREADY MARKED
      ================================================= */}

      {attendanceAlreadyMarked && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">

          <p className="text-sm font-semibold text-green-700">
            Attendance already marked.
          </p>

          <p className="mt-1 text-sm text-green-600">
            Attendance for this date has already
            been saved. You cannot mark it again.
          </p>

        </div>
      )}

      {/* =================================================
          QR SESSION CARD
      ================================================= */}

      {qrSession && (
        <Card>

          <div className="flex flex-col gap-5">

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Faculty QR Attendance
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  QR attendance session is ready.
                  Students can scan the rotating QR code
                  from their authenticated accounts.
                </p>
              </div>

              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${qrCompleted
                    ? "bg-slate-100 text-slate-600"
                    : "bg-green-100 text-green-700"
                  }`}
              >
                {qrCompleted
                  ? "Completed"
                  : "Active"}
              </span>

            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Subject
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {qrAccess?.subject_name ||
                    subjects.find(
                      (subject) =>
                        String(
                          subject.id
                        ) ===
                        String(
                          selectedSubject
                        )
                    )?.name ||
                    "—"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Students
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {qrMarkedCount} /{" "}
                  {qrTotal}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Session
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  20 minutes
                </p>
              </div>

            </div>

            <div className="flex flex-wrap gap-3">

              <button
                type="button"
                onClick={() =>
                  setQrModalOpen(true)
                }
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Open QR
              </button>

              {!qrCompleted && (
                <button
                  type="button"
                  onClick={
                    handleCompleteQR
                  }
                  disabled={qrLoading}
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  Complete Session
                </button>
              )}

            </div>

          </div>

        </Card>
      )}

      {/* =================================================
          CR ACCESS
      ================================================= */}

      {crAccess && (
        <Card>

          <div className="flex flex-col gap-5">

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  CR Attendance Access
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Share this secure link with the selected
                  Class Representative.
                </p>
              </div>

              <span className="w-fit rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                Active
              </span>

            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">

              <div>
                <p className="text-xs text-slate-500">
                  Subject
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {crAccess.subject_name ||
                    "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Attendance Date
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {crAccess.date ||
                    date}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Link Valid Until
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {crAccess.expires_at
                    ? new Date(
                      crAccess.expires_at
                    ).toLocaleString()
                    : "2 days"}
                </p>
              </div>

            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">
                Secure CR Link
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">

                <input
                  readOnly
                  value={
                    crAccess.token
                      ? `${window.location.origin}/cr-attendance/${crAccess.token}`
                      : ""
                  }
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 outline-none"
                />

                <button
                  type="button"
                  onClick={
                    handleCopyCRLink
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {crCopied
                    ? "Copied"
                    : "Copy Link"}
                </button>

              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

              <p className="text-sm text-slate-500">
                The CR attendance session remains active
                for 20 minutes after opening.
              </p>

              <button
                type="button"
                onClick={
                  handleResendCRAccess
                }
                disabled={
                  crResending
                }
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {crResending
                  ? "Resending..."
                  : "Resend Access"}
              </button>

            </div>

          </div>

        </Card>
      )}

      {/* =================================================
          DATE WARNING
      ================================================= */}

      {!dateAllowed &&
        selectedSubject &&
        !attendanceAlreadyMarked && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">

            <p className="text-sm font-semibold text-red-700">
              Attendance is not allowed for this date.
            </p>

            <p className="mt-1 text-sm text-red-600">
              Please select today, one of the previous
              3 days, or a date approved by Admin.
            </p>

          </div>
        )}

      {/* =================================================
          COLLEGE HOLIDAY / OFF LECTURE BANNERS
      ================================================= */}

      {isCollegeHoliday && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/90 p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold">
              <Calendar size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-900 flex items-center gap-2">
                <span>College Holiday / Institutional Off Day: {holidayName || "Official Holiday"}</span>
                <span className="rounded-full bg-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                  Attendance Excluded
                </span>
              </p>
              <p className="text-xs text-indigo-700 mt-0.5">
                This date has been designated by Admin as an institutional holiday. Attendance on this date is not counted toward student attendance percentages.
              </p>
            </div>
          </div>
        </div>
      )}

      {isOffLecture && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 shadow-xs">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white font-bold">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-amber-900 flex items-center gap-2">
                  <span>Off Lecture Session (No Lecture Conducted)</span>
                  <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Excluded from Total
                  </span>
                </p>
                <p className="text-xs text-amber-700 mt-0.5">
                  {offLectureReason ? `Reason: ${offLectureReason} • ` : ""}
                  This lecture is not counted in total lectures. Student attendance percentage is calculated solely from remaining conducted lectures.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleOffLecture}
              disabled={togglingOffLecture}
              className="rounded-lg bg-amber-200 hover:bg-amber-300 px-3 py-1.5 text-xs font-bold text-amber-900 transition cursor-pointer"
            >
              Resume Lecture
            </button>
          </div>
        </div>
      )}

      {/* =================================================
          MANUAL ATTENDANCE TABLE
      ================================================= */}

      <Card className="overflow-hidden p-0">

        <div className="border-b border-slate-200 px-5 py-4">

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">

            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-sm shadow-2xs">
                {attendanceStats.pct}%
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Manual Attendance Roster
                </h2>

                <p className="text-xs sm:text-sm text-slate-500">
                  Mark Present or Absent, utilize batch toggles, and export verified records.
                </p>
              </div>
            </div>

            {/* Attendance Stats Pill Bar */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700 border border-slate-200">
                Total: <strong className="text-slate-900">{attendanceStats.total}</strong>
              </span>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 border border-emerald-200">
                Present: <strong className="text-emerald-800">{attendanceStats.present}</strong>
              </span>
              <span className="rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700 border border-rose-200">
                Absent: <strong className="text-rose-800">{attendanceStats.absent}</strong>
              </span>
              <span className="rounded-lg bg-emerald-600 px-2.5 py-1 font-extrabold text-white shadow-xs">
                {attendanceStats.pct}% Present
              </span>
            </div>

          </div>

          {/* Quick Action Toolbar & Search */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-xs">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search student by name or roll..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-8.5 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white placeholder-slate-400 focus:border-indigo-600 focus:outline-hidden"
              />
            </div>

            {/* Batch Marking & CSV Export Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkAll("Present")}
                disabled={attendanceAlreadyMarked || !dateAllowed || students.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <UserCheck size={14} />
                <span>Mark All Present</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkAll("Absent")}
                disabled={attendanceAlreadyMarked || !dateAllowed || students.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <UserX size={14} />
                <span>Mark All Absent</span>
              </button>

              <button
                type="button"
                onClick={handleToggleOffLecture}
                disabled={!selectedSubject || togglingOffLecture}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                  isOffLecture
                    ? "bg-amber-600 text-white border-amber-600 shadow-xs hover:bg-amber-700"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
                title="Mark this session as off lecture so it won't count against students"
              >
                <Clock size={14} />
                <span>{isOffLecture ? "Off Lecture Marked" : "Mark as Off Lecture"}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={students.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[700px]">

            <thead className="bg-slate-50">

              <tr>

                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Student
                </th>

                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Roll No
                </th>

                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Department
                </th>

                <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Subject Att.
                </th>

                <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Overall Att.
                </th>

                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Mark Attendance
                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredStudents.length ===
                0 && !loadingStudents ? (
                <tr>

                  <td
                    colSpan="6"
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    {students.length === 0
                      ? "No students available."
                      : "No students match your search filter."}
                  </td>

                </tr>
              ) : (
                filteredStudents.map(
                  (student) => {
                    const currentStatus =
                      attendance[
                      student.student
                      ] ||
                      "Present";

                    return (
                      <tr
                        key={
                          student.student
                        }
                        className="hover:bg-slate-50"
                      >

                        <td className="px-5 py-4">

                          <p className="font-semibold text-slate-800">
                            {student.name ||
                              "Student"}
                          </p>

                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {student.roll_no ||
                            "—"}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {student.department ||
                            "—"}
                        </td>

                        <td className="px-5 py-4 text-center">
                          <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 border border-indigo-100">
                            {student.subject_attendance != null ? `${student.subject_attendance}%` : "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-center">
                          <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-100">
                            {student.overall_attendance != null ? `${student.overall_attendance}%` : "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4">

                          <div className="flex flex-wrap gap-2">

                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  student.student,
                                  "Present"
                                )
                              }
                              disabled={
                                attendanceAlreadyMarked ||
                                !dateAllowed
                              }
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1 cursor-pointer ${currentStatus ===
                                  "Present"
                                  ? "bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-500/20"
                                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                } disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                              {currentStatus === "Present" && <Check size={12} className="stroke-[3]" />}
                              <span>Present</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  student.student,
                                  "Absent"
                                )
                              }
                              disabled={
                                attendanceAlreadyMarked ||
                                !dateAllowed
                              }
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1 cursor-pointer ${currentStatus ===
                                  "Absent"
                                  ? "bg-rose-600 text-white shadow-xs ring-2 ring-rose-500/20"
                                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                } disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                              {currentStatus === "Absent" && <X size={12} className="stroke-[3]" />}
                              <span>Absent</span>
                            </button>

                          </div>

                        </td>

                      </tr>
                    );
                  }
                )
              )}

            </tbody>

          </table>

        </div>

        {/* Save */}

        <div className="flex justify-end border-t border-slate-200 px-5 py-4">

          <button
            type="button"
            onClick={
              handleSaveAttendance
            }
            disabled={
              saving ||
              attendanceAlreadyMarked ||
              !dateAllowed ||
              students.length === 0
            }
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : "Save attendance"}
          </button>

        </div>

      </Card>

      {/* =================================================
          CR MODAL
      ================================================= */}

      {crModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

            <div className="mb-5">

              <h2 className="text-xl font-bold text-slate-800">
                Generate CR Attendance Access
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Select the Class Representative who will
                manage the attendance session.
              </p>

            </div>

            {/* Subject */}

            <div className="mb-4">

              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Subject
              </label>

              <select
                value={
                  selectedSubject
                }
                onChange={(event) => {
                  setSelectedSubject(event.target.value);
                  localStorage.setItem("sms_faculty_active_subject_id", event.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              >
                {subjects.map(
                  (subject) => (
                    <option
                      key={
                        subject.id
                      }
                      value={
                        subject.id
                      }
                    >
                      {subject.name}
                    </option>
                  )
                )}
              </select>

            </div>

            {/* CR */}

            <div className="mb-4">

              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Class Representative
              </label>

              <select
                value={crStudent}
                onChange={(event) =>
                  setCrStudent(
                    event.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              >

                <option value="">
                  Select Class Representative
                </option>

                {students.map(
                  (student) => (
                    <option
                      key={
                        student.student
                      }
                      value={
                        student.student
                      }
                    >
                      {student.name ||
                        "Student"}{" "}
                      —{" "}
                      {student.roll_no ||
                        ""}
                    </option>
                  )
                )}

              </select>

            </div>

            {/* Date */}

            <div className="mb-4">

              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Attendance Date
              </label>

              <input
                type="date"
                value={date}
                onChange={(event) =>
                  setDate(
                    event.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />

            </div>

            <div className="mb-5 rounded-lg bg-blue-50 p-3">

              <p className="text-xs leading-5 text-blue-700">
                The CR access link will remain valid for
                2 days. After the CR opens the session,
                attendance remains active for 20 minutes.
                The attendance location will be recorded
                when the access is created.
              </p>

            </div>

            <div className="flex justify-end gap-3">

              <button
                type="button"
                onClick={() => {
                  setCrModalOpen(
                    false
                  );
                  setCrStudent("");
                }}
                disabled={
                  crGenerating
                }
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={
                  handleCreateCRAccess
                }
                disabled={
                  crGenerating ||
                  !crStudent
                }
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {crGenerating
                  ? "Generating..."
                  : "Generate Access"}
              </button>

            </div>

          </div>

        </div>
      )}

      {/* =================================================
          FACULTY QR MODAL
      ================================================= */}

      {qrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">

          {/* PROJECTOR / FULLSCREEN MODE OVERLAY */}
          {projectorMode ? (
            <div className="fixed inset-0 z-[100] flex flex-col justify-between bg-slate-950 p-6 sm:p-10 text-white select-none overflow-y-auto">
              {/* Projector Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-5">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                      Live Classroom Projection
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {qrAccess?.date}
                    </span>
                  </div>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {qrAccess?.subject_name} <span className="text-emerald-400 font-bold">({qrAccess?.subject_code})</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Class: {qrAccess?.class_name || "Enrolled Roster"} • Geofence Radius: 50m • Dynamic 15s QR
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {/* Sound toggle */}
                  <button
                    type="button"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition border ${
                      soundEnabled
                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-800 border-slate-700 text-slate-400"
                    }`}
                    title={soundEnabled ? "Mute scan chimes" : "Enable scan chimes"}
                  >
                    {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    <span className="hidden sm:inline">{soundEnabled ? "Chime ON" : "Muted"}</span>
                  </button>

                  {/* Manual Refresh */}
                  <button
                    type="button"
                    onClick={() => refreshQRSession(true)}
                    disabled={qrLoading}
                    className="flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-200 transition"
                  >
                    <RefreshCw size={14} className={qrLoading ? "animate-spin" : ""} />
                    <span>Refresh</span>
                  </button>

                  {/* Exit Projector button */}
                  <button
                    type="button"
                    onClick={() => setProjectorMode(false)}
                    className="flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
                  >
                    <Minimize2 size={16} />
                    <span>Exit Projector (Esc)</span>
                  </button>
                </div>
              </div>

              {/* Projector Center Content */}
              <div className="my-auto flex flex-col lg:flex-row items-center justify-center gap-10 py-6">
                {/* Huge High-Contrast QR Code */}
                <div className="flex flex-col items-center">
                  <div className="relative rounded-3xl bg-white p-6 shadow-2xl shadow-emerald-500/10 border-4 border-slate-800">
                    {qrImageUrl ? (
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=8&data=${encodeURIComponent(qrToken)}`}
                        alt="Live Faculty Attendance QR"
                        className="h-72 w-72 sm:h-96 sm:w-96 object-contain"
                      />
                    ) : (
                      <div className="flex h-96 w-96 items-center justify-center text-slate-500">
                        Generating Live Token...
                      </div>
                    )}

                    {/* Dynamic corner indicators */}
                    <div className="absolute -top-2 -left-2 w-5 h-5 border-t-2 border-l-2 border-emerald-400" />
                    <div className="absolute -top-2 -right-2 w-5 h-5 border-t-2 border-r-2 border-emerald-400" />
                    <div className="absolute -bottom-2 -left-2 w-5 h-5 border-b-2 border-l-2 border-emerald-400" />
                    <div className="absolute -bottom-2 -right-2 w-5 h-5 border-b-2 border-r-2 border-emerald-400" />
                  </div>

                  {/* Rotating Countdown Bar & Badge */}
                  <div className="mt-5 w-full max-w-md text-center">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-1.5">
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <ShieldCheck size={14} /> Anti-Proxy Dynamic QR
                      </span>
                      <span className="font-mono text-slate-300">
                        Rotates in: <span className={`font-bold ${qrSecondsLeft <= 3 ? "text-amber-400 animate-pulse" : "text-white"}`}>{qrSecondsLeft}s</span>
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                      <div
                        className={`h-full transition-all duration-1000 ${
                          qrSecondsLeft <= 3
                            ? "bg-amber-400"
                            : qrSecondsLeft <= 7
                            ? "bg-yellow-400"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.max(0, Math.min(100, (qrSecondsLeft / 15) * 100))}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      Scan from your student dashboard. Only students inside the classroom geofence are accepted.
                    </p>
                  </div>
                </div>

                {/* Live Counter & Recent Attendees Stream */}
                <div className="w-full max-w-md flex flex-col gap-4">
                  {/* Attendance Counter Card */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Class Attendance Progress
                      </span>
                      <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 text-xs font-extrabold">
                        {Math.round((qrMarkedCount / (qrTotal || 1)) * 100)}% Marked
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-4xl sm:text-5xl font-black text-white">
                        {qrMarkedCount}
                      </span>
                      <span className="text-xl font-bold text-slate-500">
                        / {qrTotal} Students
                      </span>
                    </div>
                    <div className="mt-3 w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${Math.round((qrMarkedCount / (qrTotal || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Live Scanned Attendees List */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl flex-1 flex flex-col">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                        Live Check-ins
                      </h3>
                      <span className="text-xs text-slate-500">
                        Auto-updating
                      </span>
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {qrStudents.filter(s => Boolean(s.status)).length === 0 ? (
                        <div className="py-8 text-center text-sm text-slate-500">
                          Waiting for students to scan...
                        </div>
                      ) : (
                        qrStudents
                          .filter(s => Boolean(s.status))
                          .slice(-8)
                          .reverse()
                          .map((student) => (
                            <div
                              key={student.student}
                              className="flex items-center justify-between rounded-xl bg-slate-800/80 px-3.5 py-2 border border-slate-700/50"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-400">
                                  ✓
                                </span>
                                <div className="truncate">
                                  <p className="truncate text-xs font-bold text-white">
                                    {student.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-mono">
                                    Roll: {student.roll_no || "—"}
                                  </p>
                                </div>
                              </div>
                              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 shrink-0">
                                Present
                              </span>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Projector Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500 gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Live Session ID: #{qrAccess?.id} • Updates automatically</span>
                </div>
                <div>
                  Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 font-mono">Esc</kbd> anytime to exit projector mode
                </div>
              </div>
            </div>
          ) : (
            <div className="my-8 w-full max-w-4xl rounded-2xl bg-white shadow-2xl">

              {/* Header */}

              <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-800">
                      Faculty QR Attendance
                    </h2>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-xs font-bold">
                      {qrAccess?.subject_code || "Active"}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    Students scan this QR code within 50m of the classroom. Anti-proxy token rotates every 15s.
                  </p>

                </div>

                <div className="flex items-center gap-2">
                  {/* Projector Mode Button */}
                  <button
                    type="button"
                    onClick={() => setProjectorMode(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition shadow-2xs cursor-pointer"
                    title="Enlarge for classroom projector or TV"
                  >
                    <Maximize2 size={14} />
                    <span>Projector Mode</span>
                  </button>

                  {/* Sound Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      soundEnabled
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-slate-50 border-slate-200 text-slate-500"
                    }`}
                    title={soundEnabled ? "Mute scan chimes" : "Enable scan chimes"}
                  >
                    {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    <span className="hidden sm:inline">{soundEnabled ? "Chime On" : "Muted"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setQrModalOpen(false);
                      setProjectorMode(false);
                    }}
                    className="w-fit rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>

              </div>

              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">

                {/* QR */}

                <div className="flex flex-col items-center">

                  <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

                    {qrImageUrl ? (
                      <img
                        src={
                          qrImageUrl
                        }
                        alt="Faculty attendance QR code"
                        className="h-72 w-72 object-contain sm:h-80 sm:w-80"
                      />
                    ) : (
                      <div className="flex h-80 w-80 items-center justify-center text-sm text-slate-400">
                        QR unavailable
                      </div>
                    )}

                    {/* Subtle corner marks */}
                    <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-emerald-500 rounded-tl" />
                    <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-emerald-500 rounded-tr" />
                    <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-emerald-500 rounded-bl" />
                    <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-emerald-500 rounded-br" />
                  </div>

                  {/* Dynamic 15-second countdown */}
                  <div className="mt-4 w-full max-w-[320px] text-center">
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 font-medium">
                      <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <ShieldCheck size={13} /> Anti-Proxy Rotation
                      </span>
                      <span className="font-mono text-xs">
                        Refreshes in <strong className={`font-bold ${qrSecondsLeft <= 3 ? "text-amber-600 font-black" : "text-slate-800"}`}>{qrSecondsLeft}s</strong>
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className={`h-full transition-all duration-1000 ${
                          qrSecondsLeft <= 3
                            ? "bg-amber-500"
                            : qrSecondsLeft <= 7
                            ? "bg-yellow-400"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.max(0, Math.min(100, (qrSecondsLeft / 15) * 100))}%` }}
                      />
                    </div>

                    <p className="mt-2 text-[11px] text-slate-500">
                      QR rotates every 15 seconds to prevent sharing or screenshots.
                    </p>
                  </div>

                  {qrExpiresAt && (
                    <p className="mt-1 text-xs text-slate-400">
                      Current token expires at{" "}
                      {new Date(
                        qrExpiresAt
                      ).toLocaleTimeString()}
                    </p>
                  )}

                </div>

                {/* Session Information */}

                <div className="space-y-4">

                  <div className="grid grid-cols-2 gap-3">

                    <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">

                      <p className="text-xs text-slate-500">
                        Attendance
                      </p>

                      <p className="mt-1 text-2xl font-bold text-slate-800">
                        {qrMarkedCount}/
                        {qrTotal}
                      </p>

                    </div>

                    <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">

                      <p className="text-xs text-slate-500">
                        Status
                      </p>

                      <p
                        className={`mt-1 text-sm font-bold ${qrCompleted
                            ? "text-slate-500"
                            : "text-green-600"
                          }`}
                      >
                        {qrCompleted
                          ? "Completed"
                          : "Active"}
                      </p>

                    </div>

                  </div>

                  {/* Recently scanned student alert banner */}
                  {recentlyScannedStudent && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800 animate-in fade-in duration-300">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                        ✓
                      </span>
                      <span className="truncate">
                        <strong>{recentlyScannedStudent.name}</strong> ({recentlyScannedStudent.roll_no || "Student"}) verified!
                      </span>
                    </div>
                  )}

                  {/* Student List */}

                  <div>

                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800">
                        Student Attendance
                      </h3>
                      <span className="text-xs text-slate-500">
                        {qrMarkedCount} marked
                      </span>
                    </div>

                    <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200">

                      {qrStudents.length ===
                        0 ? (
                        <div className="p-5 text-center text-sm text-slate-500">
                          No students found.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">

                          {qrStudents.map(
                            (student) => (
                              <div
                                key={
                                  student.student
                                }
                                className="flex items-center justify-between gap-3 p-3"
                              >

                                <div className="min-w-0">

                                  <p className="truncate text-sm font-semibold text-slate-800">
                                    {student.name ||
                                      "Student"}
                                  </p>

                                  <p className="text-xs text-slate-500">
                                    {student.roll_no ||
                                      "—"}
                                  </p>

                                </div>

                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${student.status ===
                                      "Present"
                                      ? "bg-green-100 text-green-700"
                                      : student.status ===
                                        "Absent"
                                        ? "bg-red-100 text-red-700"
                                        : "bg-slate-100 text-slate-500"
                                    }`}
                                >
                                  {student.status ||
                                    "Waiting"}
                                </span>

                              </div>
                            )
                          )}

                        </div>
                      )}

                    </div>

                  </div>

                  {/* Controls */}

                  <div className="flex flex-col gap-3 sm:flex-row">

                    <button
                      type="button"
                      onClick={() =>
                        refreshQRSession(
                          true
                        )
                      }
                      disabled={
                        qrLoading
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {qrLoading
                        ? "Refreshing..."
                        : "Refresh"}
                    </button>

                    {qrCompleted ? (
                      <button
                        type="button"
                        onClick={() => handleCreateFacultyQR()}
                        disabled={qrGenerating}
                        className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
                      >
                        {qrGenerating ? "Starting..." : "Start New QR Session"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={
                          handleCompleteQR
                        }
                        disabled={
                          qrLoading
                        }
                        className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                      >
                        Complete Attendance
                      </button>
                    )}

                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-3.5">

                    <p className="text-xs font-bold text-blue-800 uppercase tracking-wide">
                      Attendance Security Protocol
                    </p>

                    <ul className="mt-1.5 space-y-1 text-xs leading-5 text-blue-700">

                      <li>
                        • Students must be authenticated with student account.
                      </li>

                      <li>
                        • Anti-proxy dynamic QR token rotates every 15 seconds.
                      </li>

                      <li>
                        • Accepted strictly within 50 meters of the classroom.
                      </li>

                      <li>
                        • Each student can mark only once per session.
                      </li>

                    </ul>

                  </div>

                </div>

              </div>

            </div>
          )}

        </div>
      )}

        </>
      )}

    </div>
  );
}

export default Attendance;

