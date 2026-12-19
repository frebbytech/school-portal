import React, { useEffect, use } from "react";
import * as Yup from "yup";
import {
  Box,
  Typography,
  Container,
  Avatar,
  Divider,
  Button,
} from "@mui/material";

import Input from "@/components/inputs/Input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { updateTermDetails } from "@/api/termAPI";
import { yupResolver } from "@hookform/resolvers/yup";
import { UserContext } from "@/context/providers/UserProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { CloudUpload } from "@mui/icons-material";
import { imageProblem } from "@/lib/imageFile";

const MAX_SIGNATURE_BYTES = 400 * 1024; // the server stores it inline and caps the stored size

const schema = Yup.object({
  name: Yup.string().required("Name is required"),
  phone: Yup.string()
    .required("Phone number is required")
    .matches(/^(\+\d{1,3})?\(?\d{3}\)?\d{3}\d{4}$/, "Invalid Phone number"),
  signature: Yup.string().optional(),
});

const Headmaster = () => {
  const { updateSession, session } = use(UserContext);
  const { schoolSessionDispatch } = use(SchoolSessionContext);
  const queryClient = useQueryClient();

  const {
    handleSubmit,
    watch,
    reset,
    control,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: "",
      phone: "",
      signature: session?.headmaster?.signature || "",
    },
  });

  useEffect(() => {
    reset({
      name: session?.headmaster?.name ?? "",
      phone: session?.headmaster?.phone ?? "",
      signature: session?.headmaster?.signature ?? "",
    });
  }, [session, reset]);

  const { mutate, isPending } = useMutation({
    mutationFn: updateTermDetails,
  });

  const onSubmit = (values) => {
    if (!session?.termId) {
      schoolSessionDispatch(alertError("Choose the current term first, then save the headmaster's details."));
      return;
    }
    const details = {
      termId: session?.termId,
      type: "headmaster",
      headmaster: values,
    };

    mutate(details, {
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: ["terms"] });
        queryClient.invalidateQueries({ queryKey: ["terms/:id"] });
      },
      onSuccess: (data) => {
        updateSession({
          headmaster: details?.headmaster,
        });
        schoolSessionDispatch(alertSuccess(data));
      },
      onError: (error) => {
        schoolSessionDispatch(alertError(error));
      },
    });
  };

  // Handle file input change
  const handleFileChange = (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    const problem = imageProblem(file, { maxBytes: MAX_SIGNATURE_BYTES, label: "signature" });
    if (problem) {
      setError("signature", { type: "manual", message: problem });
      input.value = "";
      return;
    }
    clearErrors("signature");

    // setSignaturePreview(reader.result);

    const reader = new FileReader();
    reader.onloadend = () => {
      // setSignaturePreview(reader.result);
      setValue("signature", reader.result);
    };
    reader.readAsDataURL(file);
  };

  const signaturePreview = watch("signature");

  return (
    <Container
      sx={{
        borderRadius: "12px",
        bgcolor: "background.paper",
        p: 2,
      }}
    >
      <Box sx={{ placeSelf: "start" }}>
        <Typography variant="h6" color="primary">
          Headmaster Profile
        </Typography>
        <Typography variant="caption" color="text.secondary" fontStyle="italic">
          Update the headmaster&apos;s details and signature.
        </Typography>
        <Divider />
      </Box>
      <Box sx={{ mt: 4 }}>
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Name Fsession?.heald */}

          <Input
            fullWidth
            size="small"
            id="name"
            name="name"
            label="Name"
            control={control}
            margin="normal"
          />

          {/* Phone Number Field */}
          <Input
            fullWidth
            size="small"
            id="phone"
            name="phone"
            label="Phone"
            control={control}
            margin="normal"
          />

          {/* Signature Upload Field */}
          <Box sx={{ mb: 3 }}>
            <input
              accept=".png,.jpg,.jpeg,.webp"
              id="signature"
              type="file"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <label htmlFor="signature">
              <Button
                variant="outlined"
                component="span"
                startIcon={<CloudUpload />}
              >
                Upload Signature
              </Button>
            </label>
          </Box>

          {errors.signature && (
            <Typography color="error" variant="body2" role="alert" sx={{ mb: 2 }}>
              {errors.signature.message}
            </Typography>
          )}

          {/* Signature Preview */}
          {signaturePreview && (
            <Box
              sx={{
                mb: 3,
                textAlign: "center",
                border: "1px solid", borderColor: "divider",
                p: 2,
                borderRadius: "8px",
              }}
            >
              <Typography variant="h6" gutterBottom>
                Signature Preview
              </Typography>
              <Avatar
                src={signaturePreview}
                alt="Signature Preview"
                sx={{
                  width: { xs: 150, sm: 200, md: 250 },
                  height: { xs: 150, sm: 200, md: 250 },
                  mx: "auto",
                }}
                variant="rounded"
              />
            </Box>
          )}

          {/* Submit Button */}
          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              type="submit"
              loading={isPending}
              variant="contained"
              disabled={isPending}
            >
              {isPending ? "Please Wait.." : "Update Changes"}
            </Button>
          </Box>
        </form>
      </Box>
    </Container>
  );
};

export default Headmaster;
