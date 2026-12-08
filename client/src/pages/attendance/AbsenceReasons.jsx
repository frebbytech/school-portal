import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  LinearProgress,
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
import { getAbsenceReasonReport } from "@/api/attendanceAPI";
import CustomTitle from "@/components/custom/CustomTitle";
import QueryError from "@/components/QueryError";
import { formatDate } from "@/lib/dates";
import { classRows, fileName, periodProblem, share, studentRows, topReason } from "@/lib/absenceReportView";
import { downloadCsv } from "@/lib/csv";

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

const Section = ({ title, children }) => (
  <Card variant="outlined">
    <CardContent>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      <TableContainer>
        <Table size="small">{children}</Table>
      </TableContainer>
    </CardContent>
  </Card>
);

// Absences counted by the reason the teacher gave, for the whole school.
function AbsenceReasons() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [level, setLevel] = useState("");
  const problem = periodProblem(from, to);

  const report = useQuery({
    queryKey: ["absence-reasons", from, to, level],
    queryFn: () => getAbsenceReasonReport({ from, to, level }),
    enabled: !problem,
    refetchOnWindowFocus: false,
  });

  // The page keeps the last good answer while a new class loads, so the class list does not vanish
  const [shown, setShown] = useState(null);
  if (report.data && report.data !== shown) setShown(report.data);
  const data = report.data;
  const classes = (report.data || shown)?.classes || [];
  const labels = useMemo(() => Object.fromEntries((data?.byReason || []).map((r) => [r.code, r.label])), [data]);
  const totals = data?.totals;

  return (
    <Stack spacing={3}>
      <CustomTitle
        title="Absence Reasons"
        subtitle="Why students were absent, counted from the attendance registers"
        color="primary.main"
      />

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "flex-start" }}>
        <TextField
          type="date"
          size="small"
          label="From"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          type="date"
          size="small"
          label="To"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          error={Boolean(problem)}
          helperText={problem || "Leave both blank for the current term"}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          select
          size="small"
          label="Class"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          sx={{ minWidth: 180 }}
          helperText={classes.length ? " " : "Classes with registers appear here"}
        >
          <MenuItem value="">All classes</MenuItem>
          {classes.map((c) => (
            <MenuItem key={c.levelId} value={c.levelId}>{c.levelName}</MenuItem>
          ))}
        </TextField>
      </Stack>

      {report.isPending && !problem && <Skeleton variant="rounded" height={260} aria-busy="true" />}
      {report.isError && <QueryError error={report.error} onRetry={report.refetch} what="the absence report" />}

      {data && !data.range && (
        <Typography color="text.secondary">There is no current term yet, so choose a period above.</Typography>
      )}

      {data && data.range && totals.marked === 0 && (
        <Typography color="text.secondary">No attendance was recorded in this period.</Typography>
      )}

      {data && data.range && totals.marked > 0 && (
        <>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }} justifyContent="space-between">
            <Typography variant="body2" color="text.secondary">
              {formatDate(data.range.from, "D MMM YYYY")} to {formatDate(data.range.to, "D MMM YYYY")}
              {level && classes.find((c) => c.levelId === level) ? `, ${classes.find((c) => c.levelId === level).levelName}` : ""}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="outlined" onClick={() => downloadCsv(fileName("by-class", data.range), classRows(data))}>
                Download by class (CSV)
              </Button>
              <Button size="small" variant="outlined" onClick={() => downloadCsv(fileName("students", data.range), studentRows(data))}>
                Download students (CSV)
              </Button>
            </Stack>
          </Stack>

          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
            <Stat title="Absences" value={totals.absent} note={`${share(totals.absent, totals.marked)} of ${totals.marked} marks`} />
            <Stat title="With a reason" value={totals.withReason} note={share(totals.withReason, totals.absent)} />
            <Stat title="No reason given" value={totals.noReason} note={share(totals.noReason, totals.absent)} />
            <Stat title="Registers" value={totals.days} note="class days recorded" />
          </Box>

          <Section title="By reason">
            <TableHead>
              <TableRow>
                <TableCell>Reason</TableCell>
                <TableCell align="right">Absences</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Share</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.byReason.map((r) => (
                <TableRow key={r.code || "none"}>
                  <TableCell>{r.label}</TableCell>
                  <TableCell align="right">{r.count}</TableCell>
                  <TableCell>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <LinearProgress
                        variant="determinate"
                        value={totals.absent ? (r.count / totals.absent) * 100 : 0}
                        sx={{ flex: 1, height: 6, borderRadius: 3 }}
                        aria-label={`${r.label} share`}
                      />
                      <Typography variant="caption" sx={{ minWidth: 36 }}>
                        {share(r.count, totals.absent)}
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Section>

          <Section title="By class">
            <TableHead>
              <TableRow>
                <TableCell>Class</TableCell>
                <TableCell align="right">Absences</TableCell>
                <TableCell>Most common reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.byLevel.map((l) => (
                <TableRow key={l.levelId}>
                  <TableCell>{l.levelName || "Class"}</TableCell>
                  <TableCell align="right">{l.absent}</TableCell>
                  <TableCell>{topReason(l.byReason, labels)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Section>

          <Section title="Most absences">
            <TableHead>
              <TableRow>
                <TableCell>Student</TableCell>
                <TableCell>Class</TableCell>
                <TableCell align="right">Days absent</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.topStudents.map((s) => (
                <TableRow key={s._id}>
                  <TableCell>{s.fullName}</TableCell>
                  <TableCell>{s.levelName}</TableCell>
                  <TableCell align="right">{s.absent}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Section>
        </>
      )}
    </Stack>
  );
}

export default AbsenceReasons;
