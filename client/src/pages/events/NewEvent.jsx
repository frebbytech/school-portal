import React, { useState, useContext } from "react";
import {
  Container,
  Stack,
  Autocomplete,
  Typography,
  TextField,
  Avatar,
  FormLabel,
  FormHelperText,
  Button,
  Checkbox,
  FormControlLabel,
  Alert,
} from "@mui/material";
import { AddAPhoto } from "@mui/icons-material";
import { useDropzone } from "react-dropzone";
import { useForm, Controller } from "react-hook-form";
import _ from "lodash";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import CustomTitle from "@/components/custom/CustomTitle";
import { EVENT_TYPE } from "@/mockup/data/data";
import { useNavigate } from "react-router-dom";
import { eventValidationSchema } from "@/config/validationSchema";
import { yupResolver } from "@hookform/resolvers/yup";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postEvent, saveEventWithPhoto } from "@/api/eventAPI";
import Back from "@/components/Back";
import TextEditor from "@/components/custom/TextEditor";
import { UserContext } from "@/context/providers/UserProvider";
import CustomFormControl from "@/components/inputs/CustomFormControl";
import { thrownMessage } from "@/lib/formErrors";

function NewEvent() {
  const queryClient = useQueryClient();
  const { session } = useContext(UserContext);
  const { schoolSessionDispatch } = useContext(SchoolSessionContext);
  const navigate = useNavigate();
  const [showEndDate, setShowEndDate] = useState(false);
  const [profile, setProfile] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(eventValidationSchema),
    defaultValues: {
      type: "",
      title: "",
      description: "",
      album: "",
      caption: "",
      start: "",
      end: "",
    },
  });

  const { getRootProps, getInputProps, open } = useDropzone({
    noClick: true,
    noKeyboard: true,
    maxFiles: 1,
    accept: { "image/*": [".jpeg", ".png",".PNG", ".webp"] },
    maxSize: 3 * 1024 * 1024,
    multiple: false,
    onDrop: (acceptedFiles) => {
      if (!_.isEmpty(acceptedFiles)) {
        // only previewed here; the file is uploaded when the event is saved
        setPhotoFile(acceptedFiles[0]);
        setProfile(URL.createObjectURL(acceptedFiles[0]));
      }
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (payload) =>
      saveEventWithPhoto({ save: postEvent, event: payload, photoFile }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
    onSuccess: () => {
      schoolSessionDispatch(alertSuccess("Event Created"));
      navigate("/events");
    },
    onError: (error) => {
      setError("root.server", { type: "server", message: thrownMessage(error) });
      schoolSessionDispatch(alertError(error));
    },
  });

  const onSubmit = (values) => {
    mutate({
      ...values,
      session: session?.sessionId,
      term: session?.termId,
    });
  };

  return (
    <Container>
      <Back to="/events" color="primary.main" />
      <CustomTitle
        title="New Event"
        subtitle="Add an event to the school calendar. Staff are notified when it is created."
        color="text.main"
        backColor="#009fb7"
      />
      <Stack
        px={2}
        py={4}
        spacing={4}
        bgcolor="background.paper"
        component="form"
        onSubmit={handleSubmit(onSubmit)}
      >
        {errors.root?.server && (
          <Alert severity="error">{errors.root.server.message}</Alert>
        )}
        <Controller
          name="type"
          control={control}
          render={({ field }) => (
            <Autocomplete
              {...field}
              onChange={(e, value) => setValue("type", value || "", { shouldValidate: true })}
              onInputChange={(e, value, reason) => {
                if (reason === "input") setValue("type", value, { shouldValidate: true });
              }}
              freeSolo
              fullWidth
              size="small"
              options={EVENT_TYPE}
              loadingText="Please wait...."
              noOptionsText="No Event available"
              getOptionLabel={(option) => option || ""}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Select Event Type"
                  fullWidth
                  size="small"
                  error={!!errors.type}
                  helperText={errors.type?.message}
                />
              )}
            />
          )}
        />
        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Event Title"
              fullWidth
              size="small"
              error={!!errors.title}
              helperText={errors.title?.message}
            />
          )}
        />
        <Controller
          name="caption"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Event Caption"
              fullWidth
              size="small"
              error={!!errors.caption}
              helperText={errors.caption?.message}
            />
          )}
        />
        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <TextEditor
              {...field}
              label="Description"
              touched={!!errors.description}
              errors={errors.description?.message}
            />
          )}
        />
        <CustomFormControl>
          <Controller
            name="start"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Start Date / Time"
                type="datetime-local"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                error={!!errors.start}
                helperText={errors.start?.message}
              />
            )}
          />
          <Stack width="100%" direction="row">
            <FormControlLabel
              control={
                <Checkbox
                  checked={showEndDate}
                  onChange={(e) => {
                    setShowEndDate(e.target.checked);
                    if (!e.target.checked) setValue("end", "");
                  }}
                />
              }
              sx={{ whiteSpace: "no-wrap" }}
              label="End Date"
            />
            {showEndDate && (
              <Controller
                name="end"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="End Date / Time"
                    type="datetime-local"
                    fullWidth
                    size="small"
                    InputLabelProps={{ shrink: true }}
                    error={!!errors.end}
                    helperText={errors.end?.message}
                  />
                )}
              />
            )}
          </Stack>
        </CustomFormControl>
        <div>
          <FormLabel
            sx={{ color: errors.album ? "#B72136" : "var(--primary)" }}
          >
            Event Photo/Album
          </FormLabel>
          <Stack
            {...getRootProps({ className: "dropzone" })}
            sx={{
              borderRadius: 1,
              border: errors.album
                ? "1px solid #B72136"
                : "1px dotted lightgray",
              py: 8,
              px: 4,
            }}
          >
            <Avatar
              variant="square"
              src={profile}
              sx={{
                width: profile ? "50%" : 120,
                height: profile ? "50%" : 120,
                objectFit: "contain",
                alignSelf: "center",
              }}
            />
            <input {...getInputProps()} />
            <Typography textAlign="center" paragraph>
              Drag & drop your photo here
            </Typography>
            <Button variant="outlined" onClick={open} startIcon={<AddAPhoto />}>
              Upload Image
            </Button>
          </Stack>
          {errors.album && (
            <FormHelperText sx={{ color: "#B72136" }}>
              {errors.album?.message}
            </FormHelperText>
          )}
        </div>
        <Stack direction="row" justifyContent="flex-end" spacing={2}>
          <Button onClick={() => navigate("/events")}>Cancel</Button>
          <Button
            type="submit"
            disabled={isPending}
            variant="contained"
            color="primary"
          >
            Create Event
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}

export default NewEvent;
