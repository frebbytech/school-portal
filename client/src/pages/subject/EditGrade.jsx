import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  FormHelperText,
  Stack,
  TextField,
} from "@mui/material";
import React, { useContext, useEffect, useState } from "react";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import GradeRatingForm from "@/components/forms/GradeRatingForm";
import { upsertRating } from "@/lib/gradeRatings";
import { thrownMessage } from "@/lib/formErrors";
import QueryError from "@/components/QueryError";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getGrade, putGrade } from "@/api/gradeAPI";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import GradeTable from "@/components/tables/GradeTable";

function EditGrade() {
  const {
    schoolSessionState: {
      editGrades: { open, data },
    },
    schoolSessionDispatch,
  } = useContext(SchoolSessionContext);

  const queryClient = useQueryClient();
  const [grades, setGrades] = useState([]);
  const [name, setName] = useState("");
  const [saveError, setSaveError] = useState("");

  const grade = useQuery({
    queryKey: ["grade", data?._id],
    queryFn: () => getGrade(data?._id),
    enabled: !!data?._id,
    // the row from the list opens the dialog at once; the saved record replaces it
    placeholderData: data,
  });

  useEffect(() => {
    setName(grade?.data?.name ?? "");
    setGrades(grade?.data?.ratings ?? []);
    setSaveError("");
  }, [grade.data]);

  // a row with the same grade letter replaces the old one (they used to be merged by remark,
  // which dropped a grade whenever two shared a remark)
  const addRating = (rating) => setGrades((prev) => upsertRating(prev, rating));

  const handleRemoveGrade = (gradeId) => {
    const filteredGrades = grades.filter(({ id }) => id !== gradeId);
    setGrades(filteredGrades);
  };

  const { mutate, isPending } = useMutation({
    mutationFn: putGrade,
  });

  const saveGrades = () => {
    setSaveError("");
    const values = {
      _id: data?._id,
      name,
      ratings: grades,
    };

    mutate(values, {
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: ["grades"] });
      },
      onSuccess: (data) => {
        schoolSessionDispatch(alertSuccess(data));
        setGrades([]);
        handleCloseDialog();
      },
      onError: (error) => {
        setSaveError(thrownMessage(error));
        schoolSessionDispatch(alertError(error));
      },
    });
  };

  const handleCloseDialog = () => {
    schoolSessionDispatch({
      type: "editGrade",
      payload: { open: false, data: {} },
    });
  };

  return (
    <Dialog open={!!open} onClose={handleCloseDialog}>
      <CustomDialogTitle
        title="Edit Grading System"
        subtitle="Make changes to grades and remarks"
        onClose={handleCloseDialog}
      />

      <DialogContent>
        {grade.isError && (
          <QueryError error={grade.error} onRetry={grade.refetch} what="this grading system" />
        )}
        <Stack spacing={3} py={2}>
          <TextField
            label="Name of Grading System"
            size="small"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <GradeRatingForm existing={grades} onAdd={addRating} />
          <Divider>
            <Chip label="Grades" />
          </Divider>
        </Stack>

        <GradeTable data={grades} removeGrade={handleRemoveGrade} />
        {saveError && (
          <FormHelperText error sx={{ mt: 1 }}>
            {saveError}
          </FormHelperText>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCloseDialog}>Cancel</Button>
        <Button
          loading={isPending}
          variant="contained"
          disabled={grades.length === 0}
          onClick={saveGrades}
        >
          Save Changes
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default EditGrade;
