jest.mock("axios", () => jest.fn());
const axios = require("axios");
const { fetchSmsStatuses, reportUrl } = require("../../config/sms/status");

describe("config/sms/status", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    axios.mockReset();
    process.env.SMS_URL = "https://sms.example.com/api/v2/sms/send";
    process.env.SMS_API_KEY = "key-1";
    delete process.env.SMS_REPORT_URL;
  });
  afterAll(() => Object.assign(process.env, saved));

  it("works out the report address from the sending address, unless one is set", () => {
    expect(reportUrl()).toBe("https://sms.example.com/api/v2/sms/message-reports");
    process.env.SMS_REPORT_URL = "https://other.test/reports";
    expect(reportUrl()).toBe("https://other.test/reports");
    delete process.env.SMS_REPORT_URL;
    delete process.env.SMS_URL;
    expect(reportUrl()).toBeNull();
  });

  it("asks in batches of at most 1000 ids, with the api-key, and joins the answers", async () => {
    axios.mockImplementation(async ({ data }) => ({
      data: { status: "success", data: Object.fromEntries(data.msg_ids.map((id) => [id, { status: "DELIVERED" }])) },
    }));
    const ids = Array.from({ length: 2300 }, (_, i) => `id-${i}`);
    const out = await fetchSmsStatuses(ids);
    expect(out.ok).toBe(true);
    expect(out.reports).toHaveLength(2300);
    expect(axios).toHaveBeenCalledTimes(3);
    expect(axios.mock.calls[0][0].data.msg_ids).toHaveLength(1000);
    expect(axios.mock.calls[0][0].headers["api-key"]).toBe("key-1");
    expect(axios.mock.calls[0][0].method).toBe("POST");
  });

  it("says it could not ask, instead of throwing, when the provider fails or is not set up", async () => {
    axios.mockRejectedValue(new Error("boom"));
    expect(await fetchSmsStatuses(["a"])).toEqual({ ok: false });
    delete process.env.SMS_API_KEY;
    expect(await fetchSmsStatuses(["a"])).toEqual({ ok: false });
    expect(axios).toHaveBeenCalledTimes(1);
  });
});
