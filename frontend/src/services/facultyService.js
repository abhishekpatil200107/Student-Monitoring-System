import api from "./api";

export const getFaculty = async () => {
  const res = await api.get("/faculty/");
  return res.data.results || res.data;
};

export const createFaculty = async (faculty) => {
  const response = await api.post("/faculty/", faculty);
  return response.data;
};

export const updateFaculty = async (id, faculty) => {
  const response = await api.put(`/faculty/${id}/`, faculty);
  return response.data;
};

export const deleteFaculty = async (id) => {
  await api.delete(`/faculty/${id}/`);
};

export const inviteFaculty = async (payload) => {
  const data = typeof payload === "string" ? { email: payload } : payload;
  const response = await api.post("/auth/faculty/invite/", data);
  return response.data;
};

export const getFacultyCourseAssignments = async (facultyId) => {
  const response = await api.get(`/faculty/${facultyId}/course-assignments/`);
  return response.data;
};

export const updateFacultyCourseAssignments = async (facultyId, data) => {
  const response = await api.post(`/faculty/${facultyId}/course-assignments/`, data);
  return response.data;
};

/// Get students for selected subject and date
export const getFacultyAttendanceStudents = async (
  subject,
  date
) => {
  if (!subject || subject === "undefined" || subject === "null") {
    return { students: [], is_college_holiday: false, is_off_lecture: false };
  }
  const response = await api.get(
    "/attendance/faculty-students/",
    {
      params: {
        subject,
        date,
      },
    }
  );

  return response.data;
};

// Mark or update attendance
export const markFacultyAttendance = async (data) => {
  const response = await api.post(
    "/attendance/mark/",
    data
  );

  return response.data;
};

// Get attendance permissions
export const getMyAttendancePermissions = async () => {
  const response = await api.get(
    "/attendance/my-permissions/"
  );

  return response.data.results || response.data;
};
