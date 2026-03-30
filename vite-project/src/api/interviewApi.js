import axiosInstance from "./axiosConfig";

const toDateTime = (date, time) => {
  if (!date) return null;
  const safeTime = time || "00:00:00";
  return new Date(`${date}T${safeTime}`).toISOString();
};

const formatTime12Hour = (time) => {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const ampm = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${ampm}`;
};

const formatTimeRange = (timeFrom, timeTo) => {
  if (timeFrom && timeTo) {
    return `${formatTime12Hour(timeFrom)} to ${formatTime12Hour(timeTo)}`;
  }
  return "";
};

const mapStudentSlot = (slot) => ({
  id: slot.id,
  dateTime: toDateTime(slot.date, slot.time_from || slot.time),
  trainerName: slot.trainer_name,
  position: slot.position,
  status: slot.status,
  date: slot.date,
  time: slot.time,
  time_from: slot.time_from,
  time_to: slot.time_to,
  timeRange: formatTimeRange(slot.time_from, slot.time_to),
});

const mapStudentInterview = (item) => ({
  id: item.id,
  dateTime: toDateTime(item.date, item.time_from || item.time),
  trainerName: item.trainer_name,
  feedback: item.feedback,
  rating: item.score,
  status: item.status,
  joinLink: item.join_link,
  position: item.position,
  date: item.date,
  time: item.time,
  time_from: item.time_from,
  time_to: item.time_to,
  timeRange: formatTimeRange(item.time_from, item.time_to),
});

const mapTrainerSlot = (slot) => ({
  id: slot.id,
  date: slot.date,
  time: slot.time,
  time_from: slot.time_from,
  time_to: slot.time_to,
  timeRange: formatTimeRange(slot.time_from, slot.time_to),
  position: slot.position,
  status: slot.status,
  notes: slot.notes,
  join_link: slot.join_link,
  student: slot.student,
  studentName: slot.student?.name || "Not Booked",
  dateTime: toDateTime(slot.date, slot.time_from || slot.time),
});

export const getTrainerSlots = async () => {
  const response = await axiosInstance.get("/interviews/trainer/my-interviews");
  return (response.data || []).map(mapTrainerSlot);
};

export const createInterviewSlot = async (payload) => {
  const response = await axiosInstance.post("/interviews/trainer/create", payload);
  return response.data;
};

export const getTrainerNotifications = async () => {
  const response = await axiosInstance.get("/interviews/trainer/notifications");
  return response.data || [];
};

export const getAssignedStudents = async () => {
  const response = await axiosInstance.get("/interviews/trainer/assigned-students");
  return (response.data || []).map((item) => ({
    id: item.student_id,
    student_id: item.student_id,
    name: item.name,
    email: item.email,
    nextSession: item.next_interview,
  }));
};

export const getAssignedStudentProfile = async (studentId) => {
  const response = await axiosInstance.get(`/interviews/trainer/student-profile/${studentId}`);
  return response.data;
};

export const getPastInterviews = async () => {
  const response = await axiosInstance.get("/interviews/trainer/past-interviews");
  return (response.data || []).map((item) => ({
    ...item,
    date: item.date,
    student_name: item.student_name,
    studentName: item.student_name,
    position: item.position,
    score: item.score,
    feedback: item.feedback,
  }));
};

export const submitFeedback = async (interviewId, data) => {
  const response = await axiosInstance.post(`/interviews/trainer/feedback/${interviewId}`, data);
  return response.data;
};

export const completeInterview = async (interviewId) => {
  const response = await axiosInstance.post(`/interviews/trainer/complete/${interviewId}`);
  return response.data;
};

export const startInterviewSession = async (interviewId) => {
  const response = await axiosInstance.post(`/interviews/trainer/start/${interviewId}`);
  return response.data;
};

// Student helper exports used by Interview module pages
export const getAvailableSlots = async () => {
  const response = await axiosInstance.get("/interviews/student/available");
  return response.data || [];
};

export const bookSlot = async (slotId) => {
  const response = await axiosInstance.post(`/interviews/student/book/${slotId}`);
  return response.data;
};

export const getMyInterviews = async () => {
  const response = await axiosInstance.get("/interviews/student/my-interviews");
  return response.data || [];
};

const interviewApi = {
  // Student APIs (legacy component compatibility)
  getSlots: async () => {
    const response = await axiosInstance.get("/interviews/student/available");
    return (response.data || []).map(mapStudentSlot);
  },
  getInterview: async (interviewId) => {
    const response = await axiosInstance.get(`/interviews/${interviewId}`);
    return response.data;
  },
  bookSlot: async (slotId) => {
    const response = await axiosInstance.post(`/interviews/student/book/${slotId}`);
    return response.data;
  },
  getStudentInterviews: async () => {
    const response = await axiosInstance.get("/interviews/student/my-interviews");
    return (response.data || []).map(mapStudentInterview);
  },

  // Trainer APIs (legacy component compatibility)
  getTrainerInterviews: async () => getTrainerSlots(),
  createSlot: async (slotData) => createInterviewSlot(slotData),
  submitFeedback: async (interviewId, feedbackData) => submitFeedback(interviewId, feedbackData),
};

export default interviewApi;
