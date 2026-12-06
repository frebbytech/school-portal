import React, { use, useState } from "react";
import {
  Autocomplete,
  Avatar,
  Chip,
  Container,
  IconButton,
  InputAdornment,
  LinearProgress,
  ListItemText,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { Refresh, Search } from "@mui/icons-material";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import useLevel from "@/components/hooks/useLevel";
import CustomTitle from "@/components/custom/CustomTitle";
import QueryError from "@/components/QueryError";
import EmptyDataContainer from "@/components/EmptyDataContainer";
import student_icon from "@/assets/images/header/student_ico.svg";
import { EMPTY_IMAGES } from "@/config/images";
import { getStudentsPage } from "@/api/levelAPI";
import { UserContext } from "@/context/providers/UserProvider";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { genderAge } from "@/lib/studentList";

const PAGE_SIZES = [10, 25, 50, 100];
const ALL = { _id: "", type: "All classes" };

// The student list. The server sends one page at a time (with the search and class chosen
// here applied there), so a school with thousands of students opens as quickly as one
// with a few.
const StudentView = () => {
  const navigate = useNavigate();
  const { session } = use(UserContext);
  const { levelsOption } = useLevel();

  const [currentLevel, setCurrentLevel] = useState(ALL);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const term = useDebouncedValue(search.trim());

  const list = useQuery({
    queryKey: ["students-page", session?.sessionId, session?.termId, currentLevel._id, term, page, pageSize],
    queryFn: () =>
      getStudentsPage({
        sessionId: session?.sessionId,
        termId: session?.termId,
        level: currentLevel._id,
        search: term,
        page,
        limit: pageSize,
      }),
    enabled: !!session?.sessionId && !!session?.termId,
    placeholderData: keepPreviousData, // the old page stays up while the next one loads
  });

  const rows = list.data?.rows ?? [];
  const total = list.data?.total ?? 0;

  const openStudent = (student) =>
    navigate(`/student/view/${student._id}?_l=${student.levelId}`, {
      state: { studentId: student._id, levelId: student.levelId },
    });

  const resetTo = (change) => (value) => {
    change(value);
    setPage(1); // a new search or class starts again from the first page
  };

  const nothingYet = !list.isPending && !list.isError && total === 0 && !term && !currentLevel._id;

  return (
    <Container>
      <CustomTitle
        title="Students Information"
        subtitle="Track, manage and control academic and class activities"
        img={student_icon}
        color="primary.main"
        right={
          <IconButton aria-label="Refresh students" onClick={() => list.refetch()}>
            <Refresh sx={{ width: 32, height: 32 }} />
          </IconButton>
        }
      />

      {list.isError && <QueryError error={list.error} onRetry={list.refetch} what="the students" />}

      {nothingYet ? (
        <EmptyDataContainer img={EMPTY_IMAGES.student} message="No students have been added yet" />
      ) : (
        <>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ my: 2 }}>
            <TextField
              size="small"
              label="Search students"
              placeholder="Name, student ID or phone"
              value={search}
              onChange={(e) => resetTo(setSearch)(e.target.value)}
              sx={{ flex: 1 }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Autocomplete
              disableClearable
              sx={{ width: { xs: "100%", sm: 260 } }}
              options={[ALL, ...(levelsOption || [])]}
              isOptionEqualToValue={(option, value) => option._id === value._id}
              getOptionLabel={(option) => option?.type || ""}
              value={currentLevel}
              onChange={(e, value) => resetTo(setCurrentLevel)(value)}
              renderInput={(params) => <TextField {...params} label="Class" size="small" />}
            />
          </Stack>

          {list.isFetching && <LinearProgress aria-label="Loading students" />}

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Student</TableCell>
                  <TableCell>Student ID</TableCell>
                  <TableCell>Class</TableCell>
                  <TableCell>Contact</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!list.isPending && rows.length === 0 && !list.isError && (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Typography color="text.secondary">No student matches this search.</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((student) => (
                  <TableRow
                    key={student._id}
                    hover
                    tabIndex={0}
                    sx={{ cursor: "pointer" }}
                    onClick={() => openStudent(student)}
                    onKeyDown={(e) => e.key === "Enter" && openStudent(student)}
                  >
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar src={student.profile} alt="" />
                        <ListItemText
                          primary={<Typography variant="body2" sx={{ fontWeight: "bold", whiteSpace: "nowrap" }}>{student.fullName}</Typography>}
                          secondary={<Typography variant="caption">{genderAge(student)}</Typography>}
                        />
                      </Stack>
                    </TableCell>
                    <TableCell>{student.indexnumber}</TableCell>
                    <TableCell>
                      <Chip size="small" label={student.levelName || "—"} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{student.phonenumber || ""}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {student.email || ""}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={total}
            page={page - 1}
            onPageChange={(e, next) => setPage(next + 1)}
            rowsPerPage={pageSize}
            rowsPerPageOptions={PAGE_SIZES}
            onRowsPerPageChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          />
        </>
      )}
    </Container>
  );
};

export default StudentView;
