import { normalizeApiError } from "./apiError";
import api from './customAxios';



//Get all Students
export const getAllLevels = async (session, term) => {
  try {
    const res = await api({
      method: 'GET',
      url: `/levels/session`,
      params: {
        session,
        term,
      },
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};

export const getPreviousLevels = async (session, term, student) => {
  try {
    const res = await api({
      method: 'GET',
      url: `/levels/previous?session=${session}&term=${term}&student=${student || ""}`,

    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};
export const getLevel = async (id) => {
  try {
    const res = await api({
      method: 'GET',
      url: `/levels/${id}`,

    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};

export const postLevel = async (newLevel) => {
  try {
    const res = await api({
      method: 'POST',
      url: `/levels`,
      data: newLevel,
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};
export const postLevels = async (newLevel) => {
  try {
    const res = await api({
      method: 'POST',
      url: `/levels/many`,
      data: newLevel,
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};

export const generateNewCurrentLevelDetailsFromLevels = async (data) => {
  try {
    const res = await api({
      method: 'POST',
      url: `/levels/generate`,
      data,
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};

export const putLevel = async (updatedLevel) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/levels`,
      data: updatedLevel,
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};

export const assignGradeToLevel = async (updatedLevel) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/levels/grade`,
      data: updatedLevel,
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};

export const deleteManyLevels = async (levels) => {
  try {
    const res = await api({
      method: 'POST',
      url: `/levels/delete/many`,
      data: levels
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};
export const deleteLevel = async ({ id, sessionId, termId }) => {
  try {
    const res = await api({
      method: 'DELETE',
      url: `/levels`,
      params: {
        id,
        sessionId,
        termId,
      },
    });

    return res.data;
  } catch (error) {
    //console.log(error.response.data);
    throw normalizeApiError(error);
  }
};


export const getAllPreviousLevels = async (session) => {
  try {
    const res = await api({
      method: "GET",
      url: `/levels/previous`,
      params: session,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const getAllStudentsBySession = async (session) => {
  try {
    const res = await api({
      method: "POST",
      url: `/levels/students/all`,
      data: {
        sessionId: session.sessionId,
        termId: session.termId,

      },
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};




// One page of the term's students. Returns { rows, total }; the server counts the total.
export const getStudentsPage = async ({ sessionId, termId, level, search, page = 1, limit = 25 }) => {
  try {
    const res = await api({
      method: "GET",
      url: "/levels/students/page",
      params: {
        session: sessionId,
        term: termId,
        level: level || undefined,
        search: search || undefined,
        page,
        limit,
      },
    });

    const total = Number(res.headers?.["x-total-count"]);
    return { rows: Array.isArray(res.data) ? res.data : [], total: Number.isFinite(total) ? total : res.data?.length || 0 };
  } catch (error) {
    throw normalizeApiError(error);
  }
};

//////////-------------SUBJECTS----------//////////

export const getSubjectsForLevel = async (levelId) => {
  try {
    const res = await api({
      method: 'GET',
      url: `/levels/subject`,
      params: {
        levelId,
      },
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);

  }
};

export const addSubjectsToLevel = async (data) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/levels/subject`,
      data,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);

  }
};

export const getTodaysBirth = async () => {
  try {
    const res = await api({
      method: 'GET',
      url: `/levels/recent/birthday`,
    });

    return res.data;
  } catch (error) {

    throw normalizeApiError(error);
  }
};

export const getDashboardInfo = async (info) => {
  try {
    const res = await api({
      method: 'GET',
      url: `/levels/dashboard-info`,
      params: info,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

///Teacher

//Get Teacher assigned Level
export const getTeacherLevel = async (assignedLevelDetails) => {
  try {
    const res = await api({
      method: 'POST',
      url: `/levels/assign-teacher`,
      data: assignedLevelDetails,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const assignTeacherLevel = async (updatedLevel) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/levels/assign-teacher`,
      data: updatedLevel,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const unassignTeacherLevel = async (id) => {
  try {
    const res = await api({
      method: 'PUT',
      url: `/levels/unassign-teacher`,
      params: {
        id,
      },
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

//////////-------------CLASS ORDER AND PROMOTION----------//////////

// The order classes move up in, lowest first.
export const getClassOrder = async () => {
  try {
    const res = await api({ method: "GET", url: "/levels/class-order" });
    return { order: res.data?.order || [], known: res.data?.known || [] };
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const saveClassOrder = async (order) => {
  try {
    const res = await api({ method: "PUT", url: "/levels/class-order", data: { order } });
    return res.data?.order || [];
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// What promotion would do between two terms: each class, its students and where they go.
export const previewPromotion = async (terms) => {
  try {
    const res = await api({ method: "POST", url: "/levels/promotion/preview", data: terms });
    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// choices: [{ student, action }] with action promote | repeat | graduate
export const promoteStudents = async ({ terms, choices }) => {
  try {
    const res = await api({ method: "POST", url: "/levels/promotion", data: { ...terms, confirm: true, choices } });
    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};
