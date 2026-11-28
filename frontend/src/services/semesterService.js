import api from "./api";

export const getSemesters = async (params) => {
  const response = await api.get("/semesters/", { params });
  return response.data.results || response.data;
};

export const createSemester = async (data) => {
  const response = await api.post("/semesters/", data);
  return response.data;
};

export const updateSemester = async (id, data) => {
  const response = await api.put(`/semesters/${id}/`, data);
  return response.data;
};

export const deleteSemester = async (id) => {
  await api.delete(`/semesters/${id}/`);
};

export const seedDefaultSemesters = async () => {
  const response = await api.post("/semesters/seed-defaults/");
  return response.data;
};

export const getActiveSchedule = async () => {
  const response = await api.get("/semesters/active-schedule/");
  return response.data;
};
