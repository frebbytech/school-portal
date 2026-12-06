import React from "react";
import { Button } from "@mui/material";
import SimpleTable from "@/components/tables/SimpleTable";

// import student_icon from "../../assets/images/header/student_ico.svg";
import { gradeColor } from "@/config/gradeColor";
function ExamsScoreList({ details }) {
  const columns = [
    { field: "subject", title: "Subject" },
    { field: "classScore", title: "Class Score" },
    { field: "examsScore", title: "Exams Score" },
    {
      field: "totalScore",
      title: "Total Score",
      cellStyle: {
        color: "red",
      },
    },
    {
      field: "position",
      title: "Position",
    },
    {
      field: "grade",
      title: "Grade",
    },
    {
      field: "remarks",
      title: "Remarks",
      cellStyle: {
        color: "green",
      },
      render: ({ totalScore, remarks }) => {
        return (
          <Button
            size="small"
            sx={{
              width: "100%",
              color: gradeColor(totalScore).color,
              bgcolor: gradeColor(totalScore).bg,
            }}
          >
            {remarks}
          </Button>
        );
      },
    },
  ];

  return (
    <SimpleTable
      title={details?.fullName || "Student"}
      columns={columns}
      data={details?.scores}
      search={false}
      // addButtonImg={student_icon}
      addButtonMessage="No Exams Score available"
    />
  );
}

export default ExamsScoreList;
