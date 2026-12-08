jest.mock("../config/uploadFile", () => ({
  uploadFile: jest.fn(async (name, folder) => `https://files.test/${folder}${name}`),
  uploadBase64Image: jest.fn(),
  getImageAsBase64: jest.fn(),
  uploadMultipleImages: jest.fn(),
}));

const request = require("supertest");
const app = require("../app");
const Event = require("../models/eventModel");
const { createSchool, createUser, staffToken } = require("./helpers");

const base = "/api/frebbys/v1";
const as = (req, token) => req.set("Authorization", `Bearer ${token}`);
// smallest valid PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

describe("event photos are stored as files, not inside the event", () => {
  let school, admin, teacher, adminTok, teacherTok;
  beforeAll(async () => {
    school = await createSchool();
    admin = await createUser(school, "administrator");
    teacher = await createUser(school, "teacher");
    adminTok = staffToken(admin);
    teacherTok = staffToken(teacher);
  });

  const post = (payload) => as(request(app).post(`${base}/events`).send(payload), adminTok);
  const put = (payload) => as(request(app).put(`${base}/events`).send(payload), adminTok);

  it("an administrator uploads a photo and gets its address back", async () => {
    const res = await as(
      request(app).put(`${base}/events/photo`).attach("photo", PNG, { filename: "day.png", contentType: "image/png" }),
      adminTok
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatch(/^https:\/\/files\.test\/events\//);
  });

  it("a teacher cannot upload, and a file that is not an image is refused", async () => {
    const asTeacher = await as(
      request(app).put(`${base}/events/photo`).attach("photo", PNG, { filename: "day.png", contentType: "image/png" }),
      teacherTok
    );
    expect(asTeacher.status).toBe(403);
    const notImage = await as(
      request(app).put(`${base}/events/photo`).attach("photo", Buffer.from("hello"), { filename: "x.png", contentType: "image/png" }),
      adminTok
    );
    expect(notImage.status).toBe(400);
    expect((await as(request(app).put(`${base}/events/photo`), adminTok)).status).toBe(400);
  });

  it("an event keeps a photo address, and refuses a photo sent inside the request", async () => {
    expect((await post({ title: "Fair", description: "d", album: "https://files.test/events/a.png" })).status).toBe(200);
    expect((await Event.findOne({ school: school._id, title: "Fair" })).album).toBe("https://files.test/events/a.png");

    const inline = await post({ title: "Inline", description: "d", album: "data:image/png;base64,AAAA" });
    expect(inline.status).toBe(400);
    expect(inline.body).toMatch(/Upload the photo/);
    expect(await Event.countDocuments({ school: school._id, title: "Inline" })).toBe(0);

    expect((await post({ title: "Odd", description: "d", album: "javascript:alert(1)" })).status).toBe(400);
  });

  it("an older event with an inline photo can be saved unchanged but not given another inline photo", async () => {
    const legacy = await new Event({ school: school._id, title: "Old", description: "d", album: "data:image/png;base64,AAAA" }).save({
      validateBeforeSave: false,
    });
    expect((await put({ _id: legacy._id, title: "Old renamed", album: "data:image/png;base64,AAAA" })).status).toBe(200);
    const same = await Event.findById(legacy._id);
    expect(same.title).toBe("Old renamed");
    expect(same.album).toBe("data:image/png;base64,AAAA");

    expect((await put({ _id: legacy._id, album: "data:image/png;base64,BBBB" })).status).toBe(400);
    expect((await put({ _id: legacy._id, album: "https://files.test/events/new.png" })).status).toBe(200);
    expect((await Event.findById(legacy._id)).album).toBe("https://files.test/events/new.png");
  });
});
