import api from "./api";

export const getPerformanceDashboard = async () => {
  const response = await api.get("/classroom/performance/");
  return response.data;
};

export const getMyPerformance = async () => {
  const response = await api.get("/classroom/performance/my/");
  return response.data;
};

export const getFacultyPerformance = async (subjectId = null) => {
  const url = subjectId
    ? `/classroom/performance/faculty/?subject_id=${subjectId}`
    : `/classroom/performance/faculty/`;
  const response = await api.get(url);
  return response.data;
};
