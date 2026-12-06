import React, { useMemo, useState } from "react";
import {
  Chip,
  MenuItem,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { getAttendanceDashboardInfo } from "@/api/attendanceAPI";
import { useAuth } from "@/context/AuthProvider";
import QueryError from "@/components/QueryError";
import { summarizeAttendance } from "@/lib/attendanceSummary";

// Every day of the term on which the student was marked, newest first.
const AttendanceHistory = () => {
  const { user } = useAuth();
  const [month, setMonth] = useState("all");
  const [status, setStatus] = useState("all");

  // same query as the dashboard, so the two tabs share one request
  const record = useQuery({
    queryKey: ["attendanceRecord", user?._id],
    queryFn: () => getAttendanceDashboardInfo(user?._id),
    refetchOnWindowFocus: false,
    enabled: !!user?._id,
  });

  const summary = useMemo(() => summarizeAttendance(record.data, user?._id), [record.data, user?._id]);
  const rows = useMemo(
    () =>
      [...summary.days]
        .reverse()
        .filter((d) => month === "all" || d.date.format("YYYY-MM") === month)
        .filter((d) => status === "all" || (status === "present") === d.present),
    [summary.days, month, status]
  );

  if (record.isPending) {
    return <Skeleton variant="rounded" height={280} sx={{ mt: 2 }} aria-busy="true" />;
  }
  if (record.isError) {
    return <QueryError error={record.error} onRetry={record.refetch} what="your attendance history" />;
  }
  if (!summary.recorded) {
    return (
      <Typography sx={{ mt: 3 }} color="text.secondary">
        No attendance has been recorded for you this term yet.
      </Typography>
    );
  }

  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField select size="small" label="Month" value={month} onChange={(e) => setMonth(e.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="all">All months</MenuItem>
          {summary.months.map((m) => (
            <MenuItem key={m.key} value={m.key}>
              {m.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="all">Present and absent</MenuItem>
          <MenuItem value="present">Present</MenuItem>
          <MenuItem value="absent">Absent</MenuItem>
        </TextField>
      </Stack>

      {rows.length === 0 ? (
        <Typography color="text.secondary">No days match this filter.</Typography>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((d) => (
                <TableRow key={d.date.valueOf()}>
                  <TableCell>{d.date.format("ddd, D MMM YYYY")}</TableCell>
                  <TableCell>
                    <Chip size="small" label={d.present ? "Present" : "Absent"} color={d.present ? "success" : "error"} variant="outlined" />
                  </TableCell>
                  <TableCell>{d.present ? "" : d.reason || "No reason given"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Typography variant="caption" color="text.secondary">
        {rows.length} of {summary.recorded} recorded days
      </Typography>
    </Stack>
  );
};

export default AttendanceHistory;
