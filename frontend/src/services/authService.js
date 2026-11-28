import api from "./api";

export const loginUser = async (data) => {
  const response = await api.post("/auth/login/", data);
  return response.data;
};

export const registerStudent = async (data) => {
  const response = await api.post(
    "/auth/student/register/",
    data
  );
  return response.data;
};

export const verifyFacultyEmail = async ({ email, token }) => {
  const response = await api.post("/auth/faculty/verify-email/", {
    email,
    token,
  });
  return response.data;
};

export const sendFacultyPhoneOTP = async ({ email }) => {
  const response = await api.post("/auth/faculty/send-phone-otp/", {
    email,
  });
  return response.data;
};

export const completeFacultySetup = async (data) => {
  const response = await api.post("/auth/faculty/complete-setup/", data);
  return response.data;
};

export const verifyFacultyOTP = async (data) => {
  const response = await api.post(
    "/auth/faculty/verify-otp/",
    data
  );
  return response.data;
};

export const resetPassword = async (data) => {
  const response = await api.post(
    "/auth/password-reset/",
    data
  );
  return response.data;
};

export const inviteStudent = async (data) => {
  const response = await api.post("/auth/student/invite/", data);
  return response.data;
};

export const resendStudentVerification = async (data) => {
  const response = await api.post("/auth/student/resend-verification/", data);
  return response.data;
};

export const verifyStudentEmail = async ({ email, token }) => {
  const response = await api.post("/auth/student/verify-email/", {
    email,
    token,
  });
  return response.data;
};

export const sendStudentPhoneOTP = async ({ email }) => {
  const response = await api.post("/auth/student/send-phone-otp/", {
    email,
  });
  return response.data;
};

export const completeStudentSetup = async (data) => {
  const response = await api.post("/auth/student/complete-setup/", data);
  return response.data;
};
