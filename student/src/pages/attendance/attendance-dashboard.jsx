import React, { useMemo } from "react";
import {
  Box,
  Card,
  CardContent,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { Bar, Doughnut } from "react-chartjs-2";
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js";
import { useQuery } from "@tanstack/react-query";
import { getAttendanceDashboardInfo } from "@/api/attendanceAPI";
import { useAuth } from "@/context/AuthProvider";
import QueryError from "@/components/QueryError";
import { summarizeAttendance } from "@/lib/attendanceSummary";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

const Stat = ({ title, value, note }) => (
  <Card variant="outlined">
    <CardContent>
      <Typography variant="body2" color="text.secondary">
        {title}
      </Typography>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>
        {value}
      </Typography>
      {note && (
        <Typography variant="caption" color="text.secondary">
          {note}
        </Typography>
      )}
    </CardContent>
  </Card>
);

const AttendanceDashboard = () => {
  const { user } = useAuth();
  const record = useQuery({
    queryKey: ["attendanceRecord", user?._id],
    queryFn: () => getAttendanceDashboardInfo(user?._id),
    refetchOnWindowFocus: false,
    enabled: !!user?._id,
  });

  const summary = useMemo(() => summarizeAttendance(record.data, user?._id), [record.data, user?._id]);

  if (record.isPending) {
    return (
      <Stack spacing={2} sx={{ mt: 2 }} aria-busy="true">
        <Skeleton variant="rounded" height={110} />
        <Skeleton variant="rounded" height={280} />
      </Stack>
    );
  }

  if (record.isError) {
    return <QueryError error={record.error} onRetry={record.refetch} what="your attendance" />;
  }

  if (!summary.recorded) {
    return (
      <Typography sx={{ mt: 3 }} color="text.secondary">
        No attendance has been recorded for you this term yet.
      </Typography>
    );
  }

  const barData = {
    labels: summary.months.map((m) => m.label),
    datasets: [{ label: "Days present (%)", data: summary.months.map((m) => m.percent), backgroundColor: "#012E54", borderRadius: 4 }],
  };
  const doughnutData = {
    labels: ["Present", "Absent"],
    datasets: [{ data: [summary.present, summary.absent], backgroundColor: ["#2e7d32", "#c62828"] }],
  };

  return (
    <Stack spacing={3} sx={{ mt: 2 }}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
        <Stat title="Attendance this term" value={`${summary.percent}%`} note={`${summary.recorded} days recorded`} />
        <Stat title="Days present" value={summary.present} />
        <Stat title="Days absent" value={summary.absent} />
        <Stat title="Current streak" value={summary.streak} note="days present in a row" />
      </Box>

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" } }}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              By month
            </Typography>
            <Box sx={{ height: 260 }}>
              <Bar
                data={barData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
                }}
              />
            </Box>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Present and absent
            </Typography>
            <Box sx={{ height: 260 }}>
              <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: false, cutout: "65%" }} />
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Recent absences
          </Typography>
          {summary.recentAbsences.length === 0 ? (
            <Typography color="text.secondary">No absences recorded this term.</Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Reason</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {summary.recentAbsences.map(({ date, reason }) => (
                    <TableRow key={date.valueOf()}>
                      <TableCell>{date.format("dddd, D MMMM YYYY")}</TableCell>
                      <TableCell>{reason || "No reason given"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
};

export default AttendanceDashboard;
