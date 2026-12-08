import { normalizeApiError } from "./apiError";
import api from './customAxios';


//Get all Students
export const getAllEvents = async () => {
  try {
    const res = await api({
      method: 'GET',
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
      method: 'GET',
      url: `/events/${id}`,

    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const postEvent = async (newEvent) => {
  try {
    const res = await api({
      method: 'POST',
      url: `/events`,
      data: newEvent,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};



export const putEvent = async (event) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/events`,
      data: event,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const deleteEvent = async (id) => {
  try {
    const res = await api({
      method: 'DELETE',
      url: `/events/${id}`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};
export const deleteEvents = async (events) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/events/remove`,
      data: events
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// Uploads the event photo and returns the address to store on the event.
export const uploadEventPhoto = async (file) => {
  const formData = new FormData();
  formData.append("photo", file);
  try {
    const res = await api({ method: "PUT", url: `/events/photo`, data: formData });
    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// Saves an event, uploading a newly chosen photo first. The photo is stored as a file and
// the event keeps only its address (it used to hold the whole image inside the record).
export const saveEventWithPhoto = async ({ save, event, photoFile }) => {
  const album = photoFile ? await uploadEventPhoto(photoFile) : event.album;
  return save({ ...event, album });
};
