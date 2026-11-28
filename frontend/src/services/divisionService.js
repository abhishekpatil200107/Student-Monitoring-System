import api from "./api";

export const getDivisions = async () => {
  const response = await api.get("/divisions/");
  return response.data.results || response.data;
};

export const createDivision = async (data) => {
  const response = await api.post("/divisions/", data);
  return response.data;
};

export const updateDivision = async (id, data) => {
  const response = await api.put(`/divisions/${id}/`, data);
  return response.data;
};

export const deleteDivision = async (id) => {
  await api.delete(`/divisions/${id}/`);
};
