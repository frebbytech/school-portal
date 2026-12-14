import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./customAxios", () => ({ default: vi.fn() }));
import api from "./customAxios";
import { putStudentProfilePhoto, saveStudentEdit } from "./studentAPI";

beforeEach(() => api.mockReset());

describe("putStudentProfilePhoto", () => {
  it("sends the student id and the picture as a file in a multipart request", async () => {
    api.mockResolvedValue({ data: "Profile image updated!!!" });
    const file = new File(["img"], "me.png", { type: "image/png" });
    await putStudentProfilePhoto({ id: "s1", file });
    const config = api.mock.calls[0][0];
    expect(config.method).toBe("PUT");
    expect(config.url).toBe("/students/profile");
    expect(config.headers["Content-Type"]).toBe("multipart/form-data");
    expect(config.data).toBeInstanceOf(FormData);
    expect(config.data.get("_id")).toBe("s1");
    expect(config.data.get("profile")).toBe(file);
  });
});

describe("saveStudentEdit", () => {
  it("saves the details, then the photo, and answers with the details' message", async () => {
    api.mockResolvedValueOnce({ data: "Changes Saved!!!" }).mockResolvedValueOnce({ data: "Profile image updated!!!" });
    const file = new File(["img"], "me.png", { type: "image/png" });
    const message = await saveStudentEdit({ details: { _id: "s1", firstname: "Ama" }, photo: file });
    expect(message).toBe("Changes Saved!!!");
    expect(api.mock.calls.map(([c]) => c.url)).toEqual(["/students", "/students/profile"]);
    expect(api.mock.calls[0][0].data).toEqual({ _id: "s1", firstname: "Ama" }); // no picture text inside the details
  });

  it("does not touch the photo route when no new photo was chosen", async () => {
    api.mockResolvedValue({ data: "Changes Saved!!!" });
    await saveStudentEdit({ details: { _id: "s1" }, photo: null });
    expect(api.mock.calls).toHaveLength(1);
  });

  it("says the details were saved when only the photo fails", async () => {
    api.mockResolvedValueOnce({ data: "Changes Saved!!!" }).mockRejectedValueOnce({ response: { status: 400, data: "Error updating profile image.Try again later." } });
    await expect(saveStudentEdit({ details: { _id: "s1" }, photo: new File(["i"], "a.png") })).rejects.toThrow(/details were saved, but the photo was not/);
  });

  it("does not try the photo when the details are refused", async () => {
    api.mockRejectedValueOnce({ response: { status: 404, data: "Error updating student info.Try again later." } });
    await expect(saveStudentEdit({ details: { _id: "s1" }, photo: new File(["i"], "a.png") })).rejects.toBeTruthy();
    expect(api).toHaveBeenCalledTimes(1);
  });
});
