import fs from "node:fs";
import path from "node:path";
import { http, HttpResponse } from "msw";
import { server } from "../test/server";
import { getAllEvents } from "./eventAPI";
import { getAllAnnouncements } from "./announcementAPI";
import { getAllHolidays } from "./holidayAPI";
import { getAllLevels } from "./levelAPI";

const base = "http://api.test/api/frebbys/v1";

describe("student API modules report failures by throwing", () => {
  it("no API file hands the server's error back as if it were a result", () => {
    const dir = path.resolve(__dirname);
    const offenders = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".js") && !f.endsWith(".test.js"))
      .filter((f) => /return\s+(error|err)\??\.response/.test(fs.readFileSync(path.join(dir, f), "utf8")));
    expect(offenders).toEqual([]);
  });

  it("rejects with the server's message, and on no connection", async () => {
    server.use(
      http.get(`${base}/events`, () => HttpResponse.json({ message: "Events unavailable" }, { status: 500 })),
      http.get(`${base}/announcements`, () => HttpResponse.json("nope", { status: 500 })),
      http.get(`${base}/holidays`, () => HttpResponse.error())
    );
    await expect(getAllEvents()).rejects.toMatchObject({ message: "Events unavailable" });
    await expect(getAllAnnouncements()).rejects.toBe("nope");
    await expect(getAllHolidays(2026)).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });
});
