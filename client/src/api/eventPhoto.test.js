import { describe, it, expect, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import { saveEventWithPhoto } from "./eventAPI";

const base = "http://api.test/api/frebbys/v1";

describe("saveEventWithPhoto", () => {
  it("uploads a chosen photo first and saves the event with its address, not the image", async () => {
    server.use(http.put(`${base}/events/photo`, () => HttpResponse.json("https://files.test/events/a.png")));
    const save = vi.fn().mockResolvedValue("Event Created!");
    const file = new File(["x"], "a.png", { type: "image/png" });
    await saveEventWithPhoto({ save, event: { title: "Fair", album: "" }, photoFile: file });
    expect(save).toHaveBeenCalledWith({ title: "Fair", album: "https://files.test/events/a.png" });
  });

  it("saves without any upload when no new photo was chosen", async () => {
    const save = vi.fn().mockResolvedValue("ok");
    await saveEventWithPhoto({ save, event: { title: "Fair", album: "https://files.test/events/old.png" }, photoFile: null });
    expect(save).toHaveBeenCalledWith({ title: "Fair", album: "https://files.test/events/old.png" });
  });

  it("does not save the event when the upload fails, and gives the reason", async () => {
    server.use(http.put(`${base}/events/photo`, () => HttpResponse.json("Only JPEG, PNG or WebP images are allowed.", { status: 400 })));
    const save = vi.fn();
    await expect(
      saveEventWithPhoto({ save, event: { title: "Fair" }, photoFile: new File(["x"], "a.gif") })
    ).rejects.toBe("Only JPEG, PNG or WebP images are allowed.");
    expect(save).not.toHaveBeenCalled();
  });
});
