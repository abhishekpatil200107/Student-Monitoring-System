import api from "./api";

export const getDailyDiaries = async (params = {}) => {
  const config = typeof params === "number" ? { params: { page: params } } : { params };
  const response = await api.get("/daily-diary/", config);
  return response.data;
};

export const getDailyDiary = async (id) => {
  const response = await api.get(`/daily-diary/${id}/`);
  return response.data;
};

export const createDailyDiary = async (data) => {
  const response = await api.post("/daily-diary/", data);
  return response.data;
};

export const updateDailyDiary = async (id, data) => {
  const response = await api.put(`/daily-diary/${id}/`, data);
  return response.data;
};

export const patchDailyDiary = async (id, data) => {
  const response = await api.patch(`/daily-diary/${id}/`, data);
  return response.data;
};

export const reviewDailyDiary = async (id, { status, remarks }) => {
  const response = await api.patch(`/daily-diary/${id}/review/`, {
    status,
    remarks,
  });
  return response.data;
};

export const deleteDailyDiary = async (id) => {
  const response = await api.delete(`/daily-diary/${id}/`);
  return response.data;
};
