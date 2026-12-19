import ForceLightTheme from "@shared/components/ForceLightTheme";
import React, { useRef } from "react";
import _ from "lodash";
import {
  Dialog,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Typography,
} from "@mui/material";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import { useReactToPrint } from "react-to-print";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import { useQuery } from "@tanstack/react-query";
import { getExam } from "@/api/ExaminationAPI";
import ReportCard from "./ReportCard";
import { useSearchParams } from "react-router-dom";
import { gradeColor } from "@/config/gradeColor";
import { useAuth } from "@/hooks/useAuth";
import PropTypes from "prop-types";
import QueryError from "@/components/QueryError";

const ExamsItem = ({ item }) => (
  <TableRow>
    <TableCell sx={{ fontSize: 12 }}>{item.subject}</TableCell>
    <TableCell sx={{ fontSize: 12 }}>{item.classScore}</TableCell>
    <TableCell sx={{ fontSize: 12 }}>{item.examsScore}</TableCell>
    <TableCell sx={{ color: "#b72338", fontSize: "12px", fontWeight: "bold" }}>
      {item.totalScore}
    </TableCell>
    <TableCell sx={{ fontSize: 12, color: gradeColor(item.totalScore).color }}>
      {item.grade}
    </TableCell>
    <TableCell sx={{ fontSize: 12 }}>{item.remarks}</TableCell>
  </TableRow>
);

ExamsItem.propTypes = {
  item: PropTypes.shape({
    subject: PropTypes.string.isRequired,
    classScore: PropTypes.number.isRequired,
    examsScore: PropTypes.number.isRequired,
    totalScore: PropTypes.number.isRequired,
    grade: PropTypes.string.isRequired,
    remarks: PropTypes.string,
  }).isRequired,
};

const ViewExamsRecord = () => {
  const { session } = useAuth();
  const componentRef = useRef();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: student, isPending, isError, error, refetch } = useQuery({
    queryKey: ["student-exams-records", searchParams.get("report")],
    queryFn: () => getExam(searchParams.get("report")),
    enabled: !!searchParams.get("report"),
  });
  const loading = isPending && !!searchParams.get("report");

  const scorePreference = session?.exams?.scorePreference?.split("/");
  const classScorePreference = !_.isUndefined(scorePreference)
    ? scorePreference[0]
    : 50;
  const examsScorePreference = !_.isUndefined(scorePreference)
    ? scorePreference[1]
    : 50;

  //close dialog
  const handleClose = () => {
    setSearchParams((params) => {
      params.delete("report");
      return params;
    });
  };

  const reactToPrintFn = useReactToPrint({
    documentTitle: "Student Report",
    contentRef: componentRef,
  });

  return (
    <>
      <Dialog
        open={searchParams.get("report") !== null}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
      >
        <CustomDialogTitle
          title={student ? `${student.level}-${student.term}` : "Report"}
          onClose={handleClose}
        />
        <DialogActions>
          <Button variant="contained" disabled={!student} onClick={() => reactToPrintFn()}>
            Print Report
          </Button>
        </DialogActions>
        <DialogContent>
          {isError && (
            <QueryError error={error} onRetry={refetch} what="this report" />
          )}
          {loading && <Typography role="status">Loading report…</Typography>}
          <Stack>
            <Typography variant="h5">
              TOTAL SCORE - {student?.overallScore ?? "—"}
            </Typography>
          </Stack>

          <TableContainer component={Paper}>
            <Table sx={{ minWidth: 650 }} aria-label="student scores table">
              <TableHead>
                <TableRow>
                  <TableCell>SUBJECT</TableCell>
                  <TableCell>CLASS SCORE ({classScorePreference}%)</TableCell>
                  <TableCell>EXAMS SCORE ({examsScorePreference}%)</TableCell>
                  <TableCell>TOTAL SCORE (100%)</TableCell>
                  <TableCell>GRADE</TableCell>
                  <TableCell>REMARKS</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isError || loading ? null : student?.scores !== undefined ? (
                  student.scores.length !== 0 ? (
                    student.scores.map((item) => (
                      <ExamsItem key={item.subject} item={item} />
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        <Typography variant="body1">
                          No Student Record Available
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography variant="body1">
                        No Student Record Available
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
      </Dialog>
      <ForceLightTheme sheet>
        <div className="print-container" ref={componentRef}>
        {student && <ReportCard student={student} />}
      </div>
      </ForceLightTheme>
    </>
  );
};

export default React.memo(ViewExamsRecord);
