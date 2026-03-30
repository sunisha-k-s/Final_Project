import axiosInstance from "./axiosConfig";

export const createQuiz = async (quizData) => {
  const response = await axiosInstance.post("/admin/quizzes", quizData);
  return response.data;
};

export const getQuizzes = async () => {
  const response = await axiosInstance.get("/admin/quizzes");
  return response.data;
};

export const deleteQuiz = async (quizId) => {
  const response = await axiosInstance.delete(`/admin/quizzes/${quizId}`);
  return response.data;
};

export const disableQuiz = async (quizId) => {
  const response = await axiosInstance.put(`/admin/quizzes/${quizId}/disable`);
  return response.data;
};

export const addQuestion = async (questionData) => {
  const response = await axiosInstance.post("/admin/questions", questionData);
  return response.data;
};

export const getQuizQuestions = async (quizId) => {
  const response = await axiosInstance.get(`/admin/quizzes/${quizId}/questions`);
  return response.data;
};

export const approveQuestion = async (questionId) => {
  const response = await axiosInstance.put(`/admin/questions/${questionId}/approve`);
  return response.data;
};

export const rejectQuestion = async (questionId) => {
  const response = await axiosInstance.put(`/admin/questions/${questionId}/reject`);
  return response.data;
};

export const generateAIQuestions = async (payload) => {
  const response = await axiosInstance.post("/admin/generate-questions", payload);
  return response.data;
};

export const getQuizCompanies = async () => {
  const response = await axiosInstance.get("/quizzes/companies");
  return response.data;
};

export const getCompanyCategories = async (companyName, examType) => {
  const response = await axiosInstance.get(`/quizzes/companies/${encodeURIComponent(companyName)}/categories`, {
    params: { exam_type: examType },
  });
  return response.data;
};

export const getCompanyTopics = async ({ companyName, track, examType, category }) => {
  const response = await axiosInstance.get(`/quizzes/companies/${encodeURIComponent(companyName)}/topics`, {
    params: {
      track,
      exam_type: examType,
      category,
    },
  });
  return response.data;
};
