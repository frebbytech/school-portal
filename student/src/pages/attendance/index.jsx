import { Container } from "@mui/material";
import React from "react";
import { Outlet } from "react-router-dom";
import CustomTitle from "@/components/custom/CustomTitle";
import AnimatedContainer from "@/components/animations/AnimatedContainer";
import AttendanceNav from "./attendance-nav";
import attendance_ico from "@/assets/images/header/attendance.svg";

const Attendance = () => {
  return (
    <Container fullWidth>
      <CustomTitle
        title="Attendance"
        subtitle="See how often you were present this term"
        img={attendance_ico}
      />
      <AttendanceNav />
      <AnimatedContainer>
        <Outlet />
      </AnimatedContainer>
    </Container>
  );
};

export default Attendance;
