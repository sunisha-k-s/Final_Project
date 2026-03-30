import axiosInstance from "./axiosConfig";

export const getStudentAnalytics = async () => {
  const response = await axiosInstance.get("/me/analytics");
  return response.data;
};
