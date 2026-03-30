import axiosInstance from "./axiosConfig";

export const getOverview = async () => {
  const response = await axiosInstance.get("/admin/analytics/overview");
  return response.data;
};

export const getPerformance = async () => {
  const response = await axiosInstance.get("/admin/analytics/performance");
  return response.data;
};

export const getActivity = async () => {
  const response = await axiosInstance.get("/admin/analytics/activity");
  return response.data;
};
