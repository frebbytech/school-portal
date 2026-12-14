import { normalizeApiError } from "./apiError";
import api from "./customAxios";

//Get all Students details
export const getAllStudentsDetails = async (session) => {
  // console.log(session);
  try {
    const res = await api({
      method: "GET",
      url: `/students/details`,
      params: session,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// //Get all Students
// export const getAllStudentID = async () => {
//   try {
//     const res = await api({
//       method: "GET",
//       url: `/students/ids`,
//     });

//     return res.data;
//   } catch (error) {
//     throw normalizeApiError(error);
//   }
// };

//Get All Students for search

export const getStudent = async (id) => {
  try {
    const res = await api({
      method: "GET",
      url: `/students/${id}`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};
export const getStudentInfo = async (id) => {
  try {
    const res = await api({
      method: "GET",
      url: `/students/${id}/profile`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const getStudentByIndexNumber = async (id) => {
  try {
    const res = await api({
      method: "GET",
      url: `/students/index-number?id=${id}`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const getParentByStudentId = async (id) => {
  try {
    const res = await api({
      method: "GET",
      url: `/students/${id}/parent`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const postStudent = async ({ student, parent }) => {
  const formData = new FormData();
  //Student
  formData.append("profile", student.profile);
  formData.append("firstname", student.firstname);
  formData.append("surname", student.surname);
  formData.append("othername", student?.othername);
  formData.append("dateofbirth", student.dateofbirth);
  formData.append("gender", student.gender);
  formData.append("email", student?.email);
  formData.append("phonenumber", student?.phonenumber);
  formData.append("address", student.address);
  formData.append("residence", student.residence);
  formData.append("nationality", student.nationality);
  formData.append("level", student.level._id);
  formData.append("levelName", student.level?.type);
  formData.append("academicYear", student.session?.academicYear);
  formData.append("session", student.session?.sessionId);
  formData.append("term", student.session?.termId);

  //Parent
  formData.append("parentFirstName", parent.firstname);
  formData.append("parentSurName", parent.surname);
  formData.append("parentGender", parent.gender);
  formData.append("parentEmail", parent.email);
  formData.append("parentPhoneNo", parent.phonenumber);
  formData.append("parentAddress", parent.address);
  formData.append("parentNationality", parent.nationality);

  try {
    const res = await api({
      method: "POST",
      url: `/students`,
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const postNewStudent = async ({ photo, details }) => {
  const formData = new FormData();

  //Student
  formData.append("profile", photo ? photo[0] : null);
  formData.append("details", JSON.stringify(details));

  try {
    const res = await api({
      method: "POST",
      url: `/students`,
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const checkExistingStudentID = async (data) => {
  try {
    const res = await api({
      method: "POST",
      url: `/students/indexnumber`,
      data,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};
export const postManyStudents = async (data) => {
  try {
    const res = await api({
      method: "POST",
      url: `/students/many`,
      data,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const putStudent = async (updatedStudent) => {
  try {
    const res = await api({
      method: "PUT",
      url: `/students`,
      data: updatedStudent,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// Change a student's photo. Sent as a file (like the admission form), not as text inside the
// student's details.
export const putStudentProfilePhoto = async ({ id, file }) => {
  const formData = new FormData();
  formData.append("_id", id);
  formData.append("profile", file);
  try {
    const res = await api({
      method: "PUT",
      url: `/students/profile`,
      data: formData,
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// The Edit Student dialog: save the details, then the new photo if one was chosen. If the
// details save but the photo does not, the error says so, so nobody thinks nothing was saved.
export const saveStudentEdit = async ({ details, photo }) => {
  const message = await putStudent(details);
  if (!photo) return message;
  try {
    await putStudentProfilePhoto({ id: details._id, file: photo });
  } catch (error) {
    // the server's reason arrives as a plain string or as { message }
    const reason = typeof error === "string" ? error : typeof error?.message === "string" ? error.message : "Try again later.";
    const failure = new Error(`The details were saved, but the photo was not: ${reason}`);
    failure.status = error?.status;
    throw failure;
  }
  return message;
};

export const deleteStudent = async (id) => {
  try {
    const res = await api({
      method: "DELETE",
      url: `/students/${id}`,
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

export const disableStudentAccount = async ({ id, active }) => {
  try {
    const res = await api({
      method: "PATCH",
      url: `/students/disable`,
      params: {
        id,
        active,
      },
    });

    return res.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// An administrator sets a student's password by hand.
//  - `mustChange` (default true): the student chooses their own at the next sign-in.
//  - `signOut` (default true): the student is signed out of every device.
//  - `notify` ("none" | "sms" | "email" | "both") and `notifyTo` ("student" | "parents" | "both"):
//    send the new password by SMS and/or email. The password is set even if sending fails.
// Resolves to { message, signedOut, notification } so the caller can tell whether sending worked.
export const setStudentPassword = async ({
  id,
  password,
  mustChange = true,
  signOut = true,
  notify = "none",
  notifyTo = "student",
}) => {
  try {
    const data = { password, mustChange, signOut, notify };
    if (notify !== "none") data.notifyTo = notifyTo;
    const res = await api({ method: "PUT", url: `/student-auth/${id}/password`, data });
    return {
      message: res.data?.message ?? "Password set.",
      signedOut: !!res.data?.signedOut,
      notification: res.data?.notification ?? { requested: false },
    };
  } catch (error) {
    throw normalizeApiError(error);
  }
};

// Sign a student out of every device. There is no per-device list: everything issued before now
// is refused, and the student can simply sign in again.
export const signOutStudent = async (id) => {
  try {
    const res = await api({ method: "POST", url: `/student-auth/${id}/sign-out` });
    return res.data?.message ?? "The student was signed out of every device.";
  } catch (error) {
    throw normalizeApiError(error);
  }
};
