import api from "./api";

/*
-----------------------------------------
Lecture APIs
-----------------------------------------
*/

export const getLectures = async () => {
  const res = await api.get("/classroom/lectures/");
  return res.data.results || res.data;
};

export const getActiveLecture = async () => {
  try {
    const response = await api.get("/classroom/lectures/active/");
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

export const startLecture = async (data) => {
  const response = await api.post(
    "/classroom/lectures/start_lecture/",
    data
  );
  return response.data;
};

export const endLecture = async (id) => {
  const response = await api.patch(
    `/classroom/lectures/${id}/`,
    {
      status: "Completed",
    }
  );
  return response.data;
};

export const updateLecture = async (id, data) => {
  const response = await api.patch(`/classroom/lectures/${id}/`, data);
  return response.data;
};

export const deleteLecture = async (id) => {
  const response = await api.delete(`/classroom/lectures/${id}/`);
  return response.data;
};

export const downloadLecturePDF = (lectureId) => {
  window.open(
    `http://127.0.0.1:8000/api/classroom/lectures/${lectureId}/pdf/`,
    "_blank"
  );
};

/*
-----------------------------------------
Student Activity APIs
-----------------------------------------
*/

export const getActivities = async (lectureId) => {
  const response = await api.get(
    `/classroom/activities/?lecture=${lectureId}`
  );
  return response.data.results || response.data;
};

export const getStudentActivities = async (studentId) => {
  const url = studentId ? `/classroom/activities/?student=${studentId}` : "/classroom/activities/";
  const response = await api.get(url);
  return response.data.results || response.data;
};

export const updateActivity = async (id, data) => {
  const response = await api.patch(
    `/classroom/activities/${id}/`,
    data
  );
  return response.data;
};

export const deleteActivity = async (id) => {
  const response = await api.delete(`/classroom/activities/${id}/`);
  return response.data;
};

export const getPerformanceDashboard = async () => {
  const response = await api.get("/classroom/performance/");
  return response.data;
};

export const getSubjectRubric = async (subjectId) => {
  if (!subjectId) return null;
  const sId = typeof subjectId === "object" ? (subjectId?.id || subjectId?.value || subjectId?.subject_id) : subjectId;
  if (!sId) return null;
  const response = await api.get(
    `/classroom/activities/rubric/?subject_id=${sId}`
  );
  return response.data;
};

export const saveSubjectRubric = async (data) => {
  const response = await api.post("/classroom/activities/rubric/", data);
  return response.data;
};
