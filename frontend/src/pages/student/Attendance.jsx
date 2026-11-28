import { useEffect, useRef, useState, useMemo } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock3,
  CalendarDays,
  TrendingUp,
  BookOpen,
  RefreshCw,
  QrCode,
  Camera,
  CameraOff,
  MapPin,
  Calculator,
  AlertTriangle,
  ShieldCheck,
  Search,
  Filter,
  Sparkles,
} from "lucide-react";

import {
  Html5Qrcode,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";

import Card from "../../components/ui/Card";

import {
  getStudentAttendanceSummary,
  getMyAttendance,
  scanAttendanceQR,
} from "../../services/attendanceService";

function Attendance() {
  const [student, setStudent] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [history, setHistory] = useState([]);

  const [overall, setOverall] = useState({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    percentage: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =========================================================
  // SIMULATOR & HISTORY FILTER STATES
  // =========================================================
  const [historySearch, setHistorySearch] = useState("");
  const [historyFilterStatus, setHistoryFilterStatus] = useState("ALL");
  const [simExtraAttend, setSimExtraAttend] = useState(3);
  const [simExtraMiss, setSimExtraMiss] = useState(0);

  // 75% Compliance Calculator Helper
  const getComplianceInfo = (present = 0, total = 0) => {
    if (total === 0) return { status: "no_classes", text: "No classes held", badge: "gray", count: 0 };
    const pct = Math.round((present / total) * 100);
    if (pct >= 75) {
      const canMiss = Math.floor((4 * present - 3 * total) / 3);
      return {
        status: "safe",
        pct,
        count: Math.max(0, canMiss),
        text: canMiss > 0 ? `Can miss ${canMiss} class${canMiss > 1 ? "es" : ""}` : "Borderline (0 safe skip)",
        badge: "emerald",
      };
    } else {
      const mustAttend = Math.max(1, Math.ceil(3 * total - 4 * present));
      return {
        status: "shortfall",
        pct,
        count: mustAttend,
        text: `Attend next ${mustAttend} class${mustAttend > 1 ? "es" : ""} to hit 75%`,
        badge: "rose",
      };
    }
  };

  // =========================================================
  // QR SCANNER STATES
  // =========================================================

  const [scannerRunning, setScannerRunning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const [scanError, setScanError] = useState("");
  const [processingScan, setProcessingScan] = useState(false);
  const [availableCameras, setAvailableCameras] = useState([]);
  const [activeCameraIndex, setActiveCameraIndex] = useState(0);
  const [verifiedPass, setVerifiedPass] = useState(null);

  const scannerRef = useRef(null);
  const scannerStartedRef = useRef(false);
  const startingScannerRef = useRef(false);
  const scanHandledRef = useRef(false);

  const playSuccessBeep = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Audio fallback
    }
  };

  // =========================================================
  // LOCATION STATES
  // =========================================================

  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  // =========================================================
  // LOAD ATTENDANCE
  // =========================================================

  const loadAttendance = async () => {
    try {
      setLoading(true);
      setError("");

      const [summaryData, historyData] = await Promise.all([
        getStudentAttendanceSummary(),
        getMyAttendance(),
      ]);

      console.log("Student Attendance Summary:", summaryData);
      console.log("Student Attendance History:", historyData);

      setSubjects(summaryData?.subjects || []);

      setOverall({
        total: summaryData?.overall?.total || 0,
        present: summaryData?.overall?.present || 0,
        absent: summaryData?.overall?.absent || 0,
        late: summaryData?.overall?.late || 0,
        percentage: summaryData?.overall?.percentage || 0,
      });

      setStudent(
        historyData?.student ||
        summaryData?.student ||
        null
      );

      setHistory(historyData?.records || []);
    } catch (err) {
      console.error("Attendance loading error:", err);

      setError(
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        "Unable to load attendance data."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // INITIAL LOAD
  // =========================================================

  useEffect(() => {
    loadAttendance();

    return () => {
      if (
        scannerRef.current &&
        scannerStartedRef.current
      ) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => { });
      }
    };
  }, []);

  // =========================================================
  // GET STUDENT LOCATION
  // =========================================================

  const getStudentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const message =
          "Geolocation is not supported by this browser.";

        setLocationError(message);
        reject(new Error(message));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        // =====================================================
        // SUCCESS
        // =====================================================
        (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          const accuracy = position.coords.accuracy;

          console.log(
            "GPS SUCCESS:",
            latitude,
            longitude,
            "Accuracy:",
            accuracy
          );

          resolve({
            latitude,
            longitude,
            accuracy,
          });
        },

        // =====================================================
        // ERROR
        // =====================================================
        (error) => {
          console.error(
            "GPS ERROR:",
            error.code,
            error.message
          );

          let message =
            "Unable to determine your location.";

          if (error.code === 1) {
            message =
              "Location permission was denied. Please allow location access.";
          } else if (error.code === 2) {
            message =
              "Your current location could not be determined.";
          } else if (error.code === 3) {
            message =
              "Location request timed out. Please try again.";
          }

          setLocationError(message);
          reject(new Error(message));
        },

        // =====================================================
        // OPTIONS
        // =====================================================
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    });
  };

  // =========================================================
  // REFRESH CURRENT LOCATION
  // =========================================================

  const refreshCurrentLocation = async () => {
    if (locationLoading) {
      return;
    }

    setLocationLoading(true);
    setLocationError("");

    try {
      const location =
        await getStudentLocation();

      setCurrentLocation(location);

      console.log(
        "Location successfully received:",
        location
      );
    } catch (err) {
      console.error(
        "Unable to get current location:",
        err
      );

      setLocationError(
        err?.message ||
        "Unable to determine your current location."
      );
    } finally {
      setLocationLoading(false);
    }
  };

  // =========================================================
  // STOP QR SCANNER
  // =========================================================

  const stopScanner = async () => {
    try {
      if (scannerRef.current) {
        if (scannerStartedRef.current) {
          await scannerRef.current.stop();
        }

        try {
          await scannerRef.current.clear();
        } catch (clearError) {
          console.warn(
            "Scanner clear warning:",
            clearError
          );
        }
      }
    } catch (err) {
      console.error(
        "Error stopping QR scanner:",
        err
      );
    } finally {
      scannerStartedRef.current = false;
      startingScannerRef.current = false;
      scannerRef.current = null;

      setScannerRunning(false);
    }
  };

  const handleFlipCamera = async () => {
    if (!availableCameras.length || availableCameras.length < 2) {
      toast("No alternative camera detected on this device.", { icon: "📷" });
      return;
    }
    const nextIdx = (activeCameraIndex + 1) % availableCameras.length;
    await stopScanner();
    await startScanner(availableCameras[nextIdx].id);
  };

  // =========================================================
  // HANDLE QR SCAN
  // =========================================================

  const handleQRScan = async (decodedText) => {
    if (
      processingScan ||
      scanHandledRef.current
    ) {
      return;
    }

    scanHandledRef.current = true;

    setProcessingScan(true);
    setScanError("");

    setScanMessage(
      "QR detected. Checking your location..."
    );

    try {
      // Stop scanner immediately after QR detection
      await stopScanner();

      // Get fresh student location
      setLocationLoading(true);
      setLocationError("");

      const location =
        await getStudentLocation();

      setCurrentLocation(location);
      setLocationLoading(false);

      console.log(
        "Student GPS:",
        location
      );

      console.log(
        "QR Token:",
        decodedText
      );

      setScanMessage(
        "Location received. Marking your attendance..."
      );

      // Send real GPS coordinates to backend
      const response =
        await scanAttendanceQR(
          decodedText,
          location.latitude,
          location.longitude
        );

      console.log(
        "QR Attendance Response:",
        response
      );

      setScanMessage(
        response?.message ||
        "Attendance marked successfully!"
      );

      // Play audio chime and trigger haptic feedback
      playSuccessBeep();
      if (navigator.vibrate) {
        try { navigator.vibrate([80, 40, 80]); } catch {}
      }

      setVerifiedPass({
        subject_name: response?.subject_name || response?.attendance?.subject_name || "Course Session",
        subject_code: response?.subject_code || "",
        date: response?.attendance?.date || new Date().toISOString().slice(0, 10),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        distance_meters: response?.distance_meters,
        status: "Present",
      });

      // Refresh attendance data
      await loadAttendance();
    } catch (err) {
      console.error(
        "QR attendance error:",
        err
      );

      setLocationLoading(false);

      const message =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        "Unable to mark attendance.";

      setScanMessage("");
      setScanError(message);
    } finally {
      setProcessingScan(false);
    }
  };

  // =========================================================
  // START QR SCANNER
  // =========================================================

  const startScanner = async (targetCameraId = null) => {
    if (
      scannerStartedRef.current ||
      startingScannerRef.current ||
      processingScan
    ) {
      return;
    }

    startingScannerRef.current = true;
    scanHandledRef.current = false;

    setScanError("");
    setScanMessage("");
    setLocationError("");

    try {
      // Show scanner container first
      setScannerRunning(true);

      // Give React time to render scanner element
      await new Promise((resolve) =>
        setTimeout(resolve, 150)
      );

      const element =
        document.getElementById(
          "student-qr-reader"
        );

      if (!element) {
        throw new Error(
          "QR scanner container was not found."
        );
      }

      // =====================================================
      // FIND AND SELECT CAMERA
      // =====================================================

      const scanner =
        new Html5Qrcode(
          "student-qr-reader"
        );

      scannerRef.current = scanner;

      const cameras =
        await Html5Qrcode.getCameras();

      console.log(
        "AVAILABLE CAMERAS:",
        cameras
      );

      if (
        !cameras ||
        cameras.length === 0
      ) {
        throw new Error(
          "No camera found on this device."
        );
      }

      setAvailableCameras(cameras);

      let selectedCamera = null;
      if (targetCameraId) {
        selectedCamera = cameras.find((c) => c.id === targetCameraId);
      }
      if (!selectedCamera) {
        selectedCamera =
          cameras.find((camera) =>
            /back|rear|environment|world|main/i.test(
              camera.label
            )
          ) ||
          cameras[cameras.length - 1];
      }

      const activeIdx = cameras.findIndex((c) => c.id === selectedCamera.id);
      setActiveCameraIndex(activeIdx >= 0 ? activeIdx : 0);

      console.log(
        "SELECTED CAMERA:",
        selectedCamera
      );

      // =====================================================
      // START NORMAL SCANNER
      // =====================================================

      await scanner.start(
        selectedCamera.id,
        {
          fps: 15,

          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const smallestSide = Math.min(
              viewfinderWidth,
              viewfinderHeight
            );

            const size = Math.floor(
              smallestSide * 0.70
            );

            return {
              width: size,
              height: size,
            };
          },

          aspectRatio: 1,

          disableFlip: false,

          formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE,
          ],

          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        },

        async (decodedText) => {
          console.log(
            "================================="
          );

          console.log(
            "QR CODE DETECTED!"
          );

          console.log(
            "DECODED QR TEXT:",
            decodedText
          );

          console.log(
            "================================="
          );

          await handleQRScan(
            decodedText
          );
        },

        (errorMessage) => {
          // html5-qrcode sends many normal
          // frame errors while scanning.
          // These are not actual scanner failures.
          console.log(
            "QR SCANNER FRAME:",
            errorMessage
          );
        }
      );

      scannerStartedRef.current = true;

      console.log(
        "Rear camera scanner started successfully."
      );

      // =====================================================
      // GET LOCATION WHILE SCANNER IS OPEN
      // =====================================================

      refreshCurrentLocation();
    } catch (err) {
      console.error(
        "Unable to start QR scanner:",
        err
      );

      /*
       * If environment camera fails, try using
       * available camera IDs as a fallback.
       */

      try {
        console.log(
          "Trying camera ID fallback..."
        );

        if (scannerRef.current) {
          try {
            if (
              scannerStartedRef.current
            ) {
              await scannerRef.current.stop();
            }
          } catch { }

          try {
            await scannerRef.current.clear();
          } catch { }
        }

        const cameras =
          await Html5Qrcode.getCameras();

        if (
          !cameras ||
          cameras.length === 0
        ) {
          throw new Error(
            "No camera was found on this device."
          );
        }

        console.log(
          "Available cameras:",
          cameras
        );

        // Prefer cameras whose label suggests rear camera
        let selectedCamera =
          cameras.find((camera) => {
            const label =
              camera.label?.toLowerCase() ||
              "";

            return (
              label.includes("back") ||
              label.includes("rear") ||
              label.includes("environment") ||
              label.includes("main")
            );
          });

        // Otherwise use the last camera.
        // On many phones the rear camera appears later
        // in the camera list.
        if (!selectedCamera) {
          selectedCamera =
            cameras[cameras.length - 1];
        }

        console.log(
          "Fallback selected camera:",
          selectedCamera
        );

        const fallbackScanner =
          new Html5Qrcode(
            "student-qr-reader"
          );

        scannerRef.current =
          fallbackScanner;

        await fallbackScanner.start(
          selectedCamera.id,

          {
            fps: 15,

            qrbox: (
              viewfinderWidth,
              viewfinderHeight
            ) => {
              const smallestSide = Math.min(
                viewfinderWidth,
                viewfinderHeight
              );

              const size = Math.floor(
                smallestSide * 0.70
              );

              return {
                width: size,
                height: size,
              };
            },

            aspectRatio: 1,

            disableFlip: false,

            formatsToSupport: [
              Html5QrcodeSupportedFormats.QR_CODE,
            ],

            experimentalFeatures: {
              useBarCodeDetectorIfSupported: true,
            },
          },

          async (decodedText) => {
            console.log(
              "================================="
            );

            console.log(
              "QR CODE DETECTED! (FALLBACK)"
            );

            console.log(
              "DECODED QR TEXT:",
              decodedText
            );

            console.log(
              "================================="
            );

            await handleQRScan(
              decodedText
            );
          },

          (errorMessage) => {
            console.log(
              "QR FALLBACK SCAN FRAME:",
              errorMessage
            );
          }
        );

        scannerStartedRef.current =
          true;

        console.log(
          "Fallback camera started successfully."
        );

        refreshCurrentLocation();
      } catch (fallbackError) {
        console.error(
          "Camera fallback failed:",
          fallbackError
        );

        scannerStartedRef.current =
          false;

        scannerRef.current = null;

        setScannerRunning(false);

        let message =
          "Unable to access camera. Please allow camera permission and try again.";

        const combinedMessage =
          `${err?.message || ""} ${fallbackError?.message || ""
            }`.toLowerCase();

        if (
          combinedMessage.includes(
            "permission"
          ) ||
          combinedMessage.includes(
            "notallowed"
          )
        ) {
          message =
            "Camera permission was denied. Please allow camera access for this website and try again.";
        }

        setScanError(message);
      }
    } finally {
      startingScannerRef.current = false;
    }
  };

  // =========================================================
  // RETRY SCANNER
  // =========================================================

  const retryScanner = async () => {
    scanHandledRef.current = false;

    setScanError("");
    setScanMessage("");

    await startScanner();
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-gray-600">
          <RefreshCw
            size={20}
            className="animate-spin"
          />

          <span>
            Loading attendance...
          </span>
        </div>
      </div>
    );
  }

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <div className="space-y-6">
      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            My Attendance
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View your attendance and mark
            attendance using QR code.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAttendance}
          disabled={loading}
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              loading
                ? "animate-spin"
                : ""
            }
          />

          Refresh
        </button>
      </div>

      {/* =====================================================
          ERROR
      ===================================================== */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* =====================================================
          COMPACT QR ATTENDANCE CARD
      ===================================================== */}

      <Card>
        <div className="flex flex-col gap-4">
          {/* Header */}

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <QrCode size={21} />
              </div>

              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900">
                  Mark Attendance
                </h2>

                <p className="text-xs text-gray-500">
                  Scan your faculty's QR code
                </p>
              </div>
            </div>

            {!scannerRunning &&
              !processingScan && (
                <button
                  type="button"
                  onClick={startScanner}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Camera size={16} />

                  <span>
                    Scan QR
                  </span>
                </button>
              )}

            {scannerRunning && (
              <div className="flex items-center gap-2">
                {availableCameras.length > 1 && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    disabled={processingScan}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition hover:bg-gray-50 disabled:opacity-50"
                    title="Switch camera"
                  >
                    <RefreshCw size={13} />
                    <span>Flip Cam</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={stopScanner}
                  disabled={processingScan}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CameraOff size={16} />

                  <span>
                    Stop
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* =================================================
              SCANNER
          ================================================= */}

          <div
            className={
              scannerRunning
                ? "block"
                : "hidden"
            }
          >
            <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-xl border border-gray-200 bg-black">
              <div
                id="student-qr-reader"
                className="w-full"
              />
            </div>

            {/* Location notice */}

            <div className="mx-auto mt-3 flex w-full max-w-[400px] items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
              <MapPin
                size={15}
                className="shrink-0"
              />

              <span>
                Your location must be within
                the college attendance area.
              </span>
            </div>

            {/* =================================================
                CURRENT GPS LOCATION
            ================================================= */}

            <div className="mx-auto mt-3 w-full max-w-[400px] rounded-xl border border-gray-200 bg-gray-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin
                    size={16}
                    className="text-indigo-600"
                  />

                  <span className="text-sm font-semibold text-gray-800">
                    Current GPS Location
                  </span>
                </div>

                <button
                  type="button"
                  onClick={
                    refreshCurrentLocation
                  }
                  disabled={locationLoading}
                  className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={12}
                    className={
                      locationLoading
                        ? "animate-spin"
                        : ""
                    }
                  />

                  Refresh
                </button>
              </div>

              {locationLoading && (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <RefreshCw
                    size={14}
                    className="animate-spin"
                  />

                  <span>
                    Getting your GPS location...
                  </span>
                </div>
              )}

              {!locationLoading &&
                currentLocation && (
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between gap-3">
                      <span className="text-gray-500">
                        Latitude
                      </span>

                      <span className="font-medium text-gray-900">
                        {currentLocation.latitude.toFixed(
                          7
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-gray-500">
                        Longitude
                      </span>

                      <span className="font-medium text-gray-900">
                        {currentLocation.longitude.toFixed(
                          7
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className="text-gray-500">
                        Accuracy
                      </span>

                      <span className="font-medium text-gray-900">
                        ±
                        {Math.round(
                          currentLocation.accuracy
                        )}{" "}
                        meters
                      </span>
                    </div>
                  </div>
                )}

              {!locationLoading &&
                !currentLocation &&
                !locationError && (
                  <p className="text-xs text-gray-500">
                    Waiting for your location...
                  </p>
                )}

              {locationError && (
                <div className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  {locationError}
                </div>
              )}
            </div>

            {/* =================================================
                TEST LOCATION INFORMATION
            ================================================= */}

            {currentLocation && (
              <div className="mx-auto mt-3 w-full max-w-[400px] rounded-xl border border-yellow-200 bg-yellow-50 p-3">
                <p className="text-xs font-semibold text-yellow-800">
                  TEST LOCATION
                </p>

                <p className="mt-1 text-xs leading-5 text-yellow-700">
                  These are the real GPS coordinates
                  reported by your phone. We can
                  temporarily use these coordinates
                  as the backend attendance location
                  for testing.
                </p>

                <div className="mt-2 rounded-lg bg-white p-2 font-mono text-[11px] text-gray-700">
                  <div>
                    LAT:{" "}
                    {currentLocation.latitude.toFixed(
                      7
                    )}
                  </div>

                  <div>
                    LNG:{" "}
                    {currentLocation.longitude.toFixed(
                      7
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* =================================================
              PROCESSING
          ================================================= */}

          {processingScan && (
            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700">
              <RefreshCw
                size={16}
                className="animate-spin"
              />

              <span>
                {scanMessage ||
                  "Processing attendance..."}
              </span>
            </div>
          )}

          {/* =================================================
              VERIFIED PASS CARD
          ================================================= */}

          {verifiedPass && (
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3 border-b border-emerald-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
                    <CheckCircle2 size={24} />
                  </div>
                  <div>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                      Verified & Recorded
                    </span>
                    <h3 className="mt-0.5 text-base font-extrabold text-slate-900">
                      Attendance Confirmed!
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVerifiedPass(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-100/60 hover:text-slate-600 transition cursor-pointer"
                  title="Dismiss pass"
                >
                  <XCircle size={18} />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/90 p-3 border border-emerald-100 shadow-2xs">
                  <p className="text-[11px] font-medium text-slate-500">Subject</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800">
                    {verifiedPass.subject_name}
                  </p>
                  {verifiedPass.subject_code && (
                    <span className="text-[11px] font-semibold text-emerald-600">
                      {verifiedPass.subject_code}
                    </span>
                  )}
                </div>

                <div className="rounded-xl bg-white/90 p-3 border border-emerald-100 shadow-2xs">
                  <p className="text-[11px] font-medium text-slate-500">Time Verified</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800">
                    {verifiedPass.time}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {verifiedPass.date}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-100/70 px-3.5 py-2.5 text-xs text-emerald-900">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck size={14} className="text-emerald-700" />
                  Campus Geofence Verified
                </span>
                <span className="font-mono text-[11px] text-emerald-800 font-semibold">
                  {verifiedPass.distance_meters ? `${verifiedPass.distance_meters}m from college` : "Within 50m radius"}
                </span>
              </div>
            </div>
          )}

          {/* =================================================
              SUCCESS MESSAGE
          ================================================= */}

          {!processingScan &&
            scanMessage &&
            !verifiedPass && (
              <div className="flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span>
                  {scanMessage}
                </span>
              </div>
            )}

          {/* =================================================
              ERROR MESSAGE
          ================================================= */}

          {scanError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3">
              <div className="flex items-start gap-2 text-sm text-red-700">
                <XCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span>
                  {scanError}
                </span>
              </div>

              {!scannerRunning &&
                !processingScan && (
                  <button
                    type="button"
                    onClick={retryScanner}
                    className="mt-2 text-sm font-medium text-red-700 underline hover:text-red-800"
                  >
                    Try again
                  </button>
                )}
            </div>
          )}
        </div>
      </Card>

      {/* =====================================================
          OVERALL ATTENDANCE
      ===================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total */}

        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CalendarDays size={21} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Total Classes
              </p>

              <p className="mt-1 text-2xl font-bold text-gray-900">
                {overall.total}
              </p>
            </div>
          </div>
        </Card>

        {/* Present */}

        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600">
              <CheckCircle2 size={21} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Present
              </p>

              <p className="mt-1 text-2xl font-bold text-gray-900">
                {overall.present}
              </p>
            </div>
          </div>
        </Card>

        {/* Absent */}

        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <XCircle size={21} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Absent
              </p>

              <p className="mt-1 text-2xl font-bold text-gray-900">
                {overall.absent}
              </p>
            </div>
          </div>
        </Card>

        {/* Percentage */}

        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp size={21} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Attendance
              </p>

              <p className="mt-1 text-2xl font-bold text-gray-900">
                {overall.percentage}%
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* =====================================================
          SUBJECT-WISE ATTENDANCE
      ===================================================== */}

      <Card>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
            <BookOpen size={20} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Subject-wise Attendance
            </h2>

            <p className="text-sm text-gray-500">
              Attendance details for each subject
            </p>
          </div>
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
            No subject attendance records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-3">
                    Subject
                  </th>

                  <th className="px-4 py-3">
                    Semester
                  </th>

                  <th className="px-4 py-3">
                    Classes
                  </th>

                  <th className="px-4 py-3">
                    Present
                  </th>

                  <th className="px-4 py-3">
                    Absent
                  </th>

                  <th className="px-4 py-3">
                    Attendance
                  </th>

                  <th className="px-4 py-3">
                    75% Target Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {subjects.map(
                  (subject, index) => {
                    const compliance = getComplianceInfo(subject?.present || 0, subject?.total || 0);
                    return (
                    <tr
                      key={
                        subject?.subject?.id ||
                        index
                      }
                      className="text-sm text-gray-700 hover:bg-slate-50/60 transition"
                    >
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {subject?.subject
                              ?.name ||
                              "—"}
                          </p>

                          <p className="text-xs text-gray-500 font-mono">
                            {subject?.subject
                              ?.code ||
                              "—"}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {subject?.subject
                          ?.semester ||
                          "—"}
                      </td>

                      <td className="px-4 py-4 font-semibold text-slate-800">
                        {subject?.total || 0}
                      </td>

                      <td className="px-4 py-4 font-semibold text-emerald-600">
                        {subject?.present || 0}
                      </td>

                      <td className="px-4 py-4 font-semibold text-rose-600">
                        {subject?.absent || 0}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${Number(
                            subject?.percentage ||
                            0
                          ) >= 75
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                            }`}
                        >
                          {subject?.percentage ||
                            0}
                          %
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        {compliance.status === "safe" ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                            <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
                            <span>{compliance.text}</span>
                          </span>
                        ) : compliance.status === "shortfall" ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
                            <AlertTriangle size={13} className="text-rose-600 shrink-0" />
                            <span>{compliance.text}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">No classes held</span>
                        )}
                      </td>
                    </tr>
                  )})}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* =====================================================
          INTERACTIVE 75% ATTENDANCE SIMULATOR
      ===================================================== */}
      <Card>
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Calculator size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>75% Attendance Planner & Simulator</span>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                  Daily Tool
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Predict how attending or skipping upcoming lectures impacts your overall percentage
              </p>
            </div>
          </div>
        </div>

        {(() => {
          const projectedTotal = overall.total + simExtraAttend + simExtraMiss;
          const projectedPresent = overall.present + simExtraAttend;
          const projectedPct = projectedTotal > 0 ? ((projectedPresent / projectedTotal) * 100).toFixed(1) : overall.percentage;
          const meetsTarget = Number(projectedPct) >= 75;

          return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
              {/* Controls */}
              <div className="md:col-span-2 space-y-4 bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase mb-1.5">
                    <span>Attend Next Lectures (+{simExtraAttend})</span>
                    <span className="text-emerald-600 font-extrabold text-sm">+{simExtraAttend} attended</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    value={simExtraAttend}
                    onChange={(e) => setSimExtraAttend(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 font-medium mt-1">
                    <span>0 classes</span>
                    <span>5 classes</span>
                    <span>10 classes</span>
                    <span>15 classes</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase mb-1.5">
                    <span>Miss / Skip Next Lectures (+{simExtraMiss})</span>
                    <span className="text-rose-600 font-extrabold text-sm">+{simExtraMiss} missed</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={simExtraMiss}
                    onChange={(e) => setSimExtraMiss(Number(e.target.value))}
                    className="w-full accent-rose-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 font-medium mt-1">
                    <span>0 classes</span>
                    <span>3 classes</span>
                    <span>6 classes</span>
                    <span>10 classes</span>
                  </div>
                </div>
              </div>

              {/* Simulation Result Output */}
              <div className={`flex flex-col items-center justify-center p-5 rounded-2xl border ${
                meetsTarget ? "bg-emerald-50/80 border-emerald-200 text-emerald-900" : "bg-rose-50/80 border-rose-200 text-rose-900"
              }`}>
                <p className="text-xs uppercase font-extrabold tracking-wider opacity-80">
                  Projected Attendance
                </p>
                <p className="text-4xl font-black mt-1">
                  {projectedPct}%
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  {meetsTarget ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-xs font-bold">
                      <ShieldCheck size={13} />
                      Safe for Exams (≥75%)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 text-white px-2.5 py-0.5 text-xs font-bold">
                      <AlertTriangle size={13} />
                      Shortfall Alert (&lt;75%)
                    </span>
                  )}
                </div>
                <p className="text-[11px] opacity-75 mt-2 text-center font-medium">
                  {projectedPresent} attended out of {projectedTotal} total scheduled
                </p>
              </div>
            </div>
          );
        })()}
      </Card>

      {/* =====================================================
          ATTENDANCE HISTORY
      ===================================================== */}

      <Card>
        <div className="mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <Clock3 size={20} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Attendance History
              </h2>

              <p className="text-sm text-gray-500">
                Your past verified attendance logs and date stamps
              </p>
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search subject or date..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="pl-8.5 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white placeholder-slate-400 focus:border-indigo-600 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              {["ALL", "PRESENT", "ABSENT"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setHistoryFilterStatus(st)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition cursor-pointer ${
                    historyFilterStatus === st
                      ? "bg-white text-indigo-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {(() => {
          const filteredHistory = history.filter((item) => {
            const matchSearch =
              !historySearch ||
              (item?.subject?.name || item?.subject_name || "").toLowerCase().includes(historySearch.toLowerCase()) ||
              (item?.date || "").includes(historySearch);
            const matchStatus =
              historyFilterStatus === "ALL" ||
              item?.status?.toUpperCase() === historyFilterStatus;
            return matchSearch && matchStatus;
          });

          if (filteredHistory.length === 0) {
            return (
              <div className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
                {history.length === 0
                  ? "No attendance history found."
                  : "No attendance records match your filter."}
              </div>
            );
          }

          return (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">
                      Date
                    </th>

                    <th className="px-4 py-3">
                      Subject
                    </th>

                    <th className="px-4 py-3">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredHistory.map(
                    (record, index) => {
                      const status =
                        record?.status ||
                        "—";

                      const subjectName =
                        record?.subject
                          ?.name ||
                        record?.subject_name ||
                        "—";

                      return (
                        <tr
                          key={
                            record?.id ||
                            index
                          }
                          className="text-sm text-gray-700 hover:bg-slate-50/60"
                        >
                          <td className="px-4 py-4 font-mono text-xs text-slate-600">
                            {record?.date ||
                              "—"}
                          </td>

                          <td className="px-4 py-4">
                            <div>
                              <p className="font-semibold text-gray-900">
                                {
                                  subjectName
                                }
                              </p>

                              {record?.subject
                                ?.code && (
                                  <p className="text-xs text-gray-500 font-mono">
                                    {
                                      record
                                        .subject
                                        .code
                                    }
                                  </p>
                                )}
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status ===
                                "Present"
                                ? "bg-emerald-100 text-emerald-800"
                                : status ===
                                  "Absent"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-800"
                                }`}
                            >
                              {status ===
                                "Present" && (
                                  <CheckCircle2
                                    size={13}
                                  />
                                )}

                              {status ===
                                "Absent" && (
                                  <XCircle
                                    size={13}
                                  />
                                )}

                              {status ===
                                "Late" && (
                                  <Clock3
                                    size={13}
                                  />
                                )}

                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            </div>
          );
        })()}
      </Card>
    </div>
  );
}

export default Attendance;