import React from "react";
import { Dialog, DialogContent } from "@mui/material";
import useIsPhone from "@/hooks/useIsPhone";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import ReportCard from "./ReportCard";

const ExamsReport = ({ open, setOpen, student }) => {
  const isPhone = useIsPhone();
  //close dialog
  const handleClose = () => {
    setOpen(false);
  };
  

  return (
    <>
      <Dialog open={open} onClose={handleClose} fullWidth fullScreen={isPhone} maxWidth="md">
        <CustomDialogTitle title="Report Card" onClose={handleClose} />

        <DialogContent>
          <ReportCard student={student} />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default React.memo(ExamsReport);
