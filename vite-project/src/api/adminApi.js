import axiosInstance from "./axiosConfig";

export const getPendingTrainers = async () => {
  const response = await axiosInstance.get("/admin/trainers/pending");
  return response.data;
};

export const getApprovedTrainers = async () => {
  const response = await axiosInstance.get("/admin/trainers/approved");
  return response.data;
};

export const approveTrainer = async (trainerId) => {
  const response = await axiosInstance.put(`/admin/trainers/${trainerId}/approve`);
  return response.data;
};

export const rejectTrainer = async (trainerId) => {
  const response = await axiosInstance.put(`/admin/trainers/${trainerId}/reject`);
  return response.data;
};

export const disableTrainer = async (trainerId) => {
  const response = await axiosInstance.put(`/admin/trainers/${trainerId}/disable`);
  return response.data;
};

export const getAdminDashboard = async () => {
  const response = await axiosInstance.get("/admin/dashboard");
  return response.data;
};
