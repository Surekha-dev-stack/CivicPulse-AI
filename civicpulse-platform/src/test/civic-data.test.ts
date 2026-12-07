import { describe, it, expect } from "vitest";
import { SAMPLE_COMPLAINTS, nextComplaintId, computeStats, analyzeComplaint, setStatus } from "../lib/civic-data";

describe("civic data rules", () => {
  it("generates the next unique complaint ID", () => {
    const id = nextComplaintId(SAMPLE_COMPLAINTS);
    expect(id).toMatch(/^CP-\d{4}-1009$/);
    expect(SAMPLE_COMPLAINTS.some((c) => c.id === id)).toBe(false);
  });
  it("counts pending, in progress and resolved for the dashboard", () => {
    const s = computeStats(SAMPLE_COMPLAINTS);
    expect(s.total).toBe(8);
    expect(s.resolved).toBe(3);
    expect(s.inProgress).toBe(2);
    expect(s.pending).toBe(3);
  });
  it("suggests a category and department from the text", () => {
    const a = analyzeComplaint({ title: "Big pothole", description: "Pothole on road caused accident", location: "Main Road" }, SAMPLE_COMPLAINTS);
    expect(a.category).toBe("Road damage");
    expect(a.department).toBe("Roads & Buildings");
    expect(a.duplicates.length).toBeGreaterThan(0);
  });
  it("status update fills the timeline up to the new status", () => {
    const c = setStatus(SAMPLE_COMPLAINTS[4]!, "Resolved");
    expect(c.status).toBe("Resolved");
    expect(c.history.at(-1)?.status).toBe("Resolved");
  });
});
