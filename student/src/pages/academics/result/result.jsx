import {
  Badge,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import React, { useState } from "react";

import ExamsReport from "./ExamsReport";
//
import GroupIcon from "@mui/icons-material/Group";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";

import { NoteAltRounded, Person, RefreshRounded } from "@mui/icons-material";
import { useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getExam } from "@/api/ExaminationAPI";
import CustomTitle from "@/components/custom/CustomTitle";
import { gradeColor } from "@/config/gradeColor";
import RecordSkeleton from "@/components/skeleton/RecordSkeleton";
import { useAuth } from "@/context/AuthProvider";
import ExamsScoreList from "./ExamsScoreList";
import QueryError from "@/components/QueryError";
import { barValue, percentText, subjectText } from "@/lib/resultView";

function Result() {
  const { session } = useAuth();
  const { state } = useLocation();
  const { id } = useParams();
  const [openReport, setOpenReport] = useState(false);

  const exams = useQuery({
    queryKey: ["exams-id", id],
    queryFn: () => getExam(id),
    enabled: !!id,
  });

  //OPEN Report
  const handleOpenReport = () => {
    setOpenReport(true);
  };


  return (
    <>
      <>
        {exams.isPending ? (
          <RecordSkeleton />
        ) : exams?.isError ? (
          <Stack spacing={2}>
            <CustomTitle title="My Result" subtitle="Your scores for this term" color="primary.main" showBack={true} to={state?.prevPath} />
            <QueryError error={exams.error} onRetry={exams.refetch} what="this result" />
          </Stack>
        ) : (
          <>
            <CustomTitle
              title="My Result"
              subtitle="Your scores, grades and positions for this term"
              color="primary.main"
              showBack={true}
              to={state?.prevPath}
            />
            {/* Dashboard hero  */}
            <Card sx={{ margin: "auto", p: 1 }}>
              <CardContent sx={{ p: 1 }}>
                {/* Header */}
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  width="100%"
                >
                  <Box
                    display="flex"
                    flexDirection={{
                      xs: "column",
                      md: "row",
                    }}
                    alignItems="center"
                    gap={2}
                    flex={1}
                  >
                    {/* Circular Progress with Text */}
                    <Box>
                      <Box
                        sx={{
                          position: "relative",
                          display: "inline-flex",
                        }}
                      >
                        {/* Non-completed part */}
                        <CircularProgress
                          variant="determinate"
                          value={100} // Always render the full circle as light gray
                          size={90}
                          thickness={3}
                          sx={{
                            color: "lightgray",
                          }}
                        />
                        <CircularProgress
                          variant="determinate"
                          value={barValue(exams.data?.scorePercentage)}
                          size={90}
                          thickness={3}
                          sx={{
                            color: gradeColor(exams.data?.scorePercentage).bg,

                            position: "absolute", // Stack it on top of the gray progress
                            left: 0,
                            // bgcolor:'lightgray'
                          }} // Optional styling for 100%
                        />
                        <Box
                          sx={{
                            top: 0,
                            left: 0,
                            bottom: 0,
                            right: 0,
                            position: "absolute",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Typography
                            variant="h6"
                            component="div"
                            color="text.primary"
                          >
                            {percentText(exams?.data?.scorePercentage)}
                          </Typography>
                        </Box>
                      </Box>
                      <Typography>Performance </Typography>
                    </Box>
                    <Box>
                      <Typography variant="h4">
                        {exams?.data?.fullName}
                        <Badge
                          color="success"
                          variant="dot"
                          overlap="circular"
                          sx={{ marginLeft: 1 }}
                        >
                          <Person color="success" />
                        </Badge>
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        textTransform="uppercase"
                      >
                        {exams.data?.indexnumber} | {exams.data?.level}
                      </Typography>
                    </Box>
                  </Box>
                  <IconButton aria-label="Refresh"
                    sx={{ justifySelf: "flex-end" }}
                    onClick={exams.refetch}
                  >
                    <RefreshRounded
                      sx={{
                        width: { xs: 24, md: 40 },
                        height: { xs: 24, md: 40 },
                      }}
                    />
                  </IconButton>
                </Box>

                {/* Progress Section */}
                <Box mt={2}>
                  <Typography variant="body2" color="text.secondary">
                    Your results for {session?.academicYear}, {session?.term}.
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Results are available for {exams.data?.entry?.completed ?? 0} of{" "}
                    {exams.data?.entry?.total ?? 0} subjects so far.
                  </Typography>
                  <Box mt={2} display="flex" alignItems="center" gap={1}>
                    <Typography
                      variant="body2"
                      fontWeight="bold"
                      color="primary"
                    >
                      Subjects with results
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={barValue(exams?.data?.entry?.percent)}
                    color="primary"
                    sx={{
                      height: 8,
                      borderRadius: 1,
                      mt: 1,
                    }}
                  />
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography variant="body2" color="text.secondary" mt={0.5}>
                      {percentText(exams?.data?.entry?.percent)}
                    </Typography>
                    <Typography textAlign="center" fontSize={11}>
                      {exams?.data?.entry?.completed ?? 0}/
                      {exams?.data?.entry?.total ?? 0} subjects
                    </Typography>
                  </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Statistics Section */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Box textAlign="center">
                      <GroupIcon color="info" />
                      <Typography variant="body1" color="info.main">
                        {exams?.data?.overallScore ?? 0}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Total Score
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 6, md: 4 }}>
                    <Box textAlign="center">
                      <GroupIcon color="success" />
                      <Typography variant="body1" color="success" sx={{ overflowWrap: "anywhere" }}>
                        {subjectText(exams.data?.entry?.bestScoreSubject)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Best Scoring Subject
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 6, md: 4 }}>
                    <Box textAlign="center">
                      <AssignmentTurnedInIcon color="error" />
                      <Typography variant="body1" color="error" sx={{ overflowWrap: "anywhere" }}>
                        {subjectText(exams.data?.entry?.worstScoreSubject)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Least Scoring Subject
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
                <Divider sx={{ my: 2 }} />

                <Box py={2} display="flex" justifyContent="flex-end">
                  <Button
                    variant="contained"
                    startIcon={<NoteAltRounded />}
                    onClick={handleOpenReport}
                  >
                    View Report
                  </Button>
                </Box>
              </CardContent>
            </Card>

            <Box>
              <ExamsScoreList details={exams.data} />
            </Box>
          </>
        )}
      </>

      <ExamsReport
        open={openReport}
        setOpen={setOpenReport}
        student={exams.data}
      />
    </>
  );
}

export default Result;
