import api from "./api";

export const getYears = async () => {
  const response = await api.get("/years/");
  return response.data.results || response.data;
};

export const createYear = async (data) => {
  const response = await api.post("/years/", data);
  return response.data;
};

export const updateYear = async (id, data) => {
  const response = await api.put(`/years/${id}/`, data);
  return response.data;
};

export const deleteYear = async (id) => {
  await api.delete(`/years/${id}/`);
};
