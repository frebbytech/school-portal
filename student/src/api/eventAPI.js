import { normalizeApiError } from "./apiError";
import api from "./customAxios";

//Get all Students
export const getAllEvents = async () => {
  try {
    const res = await api({
      method: "GET",
      url: `/events`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const getEvent = async (id) => {
  try {
    const res = await api({
      method: "GET",
      url: `/events/${id}`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};
