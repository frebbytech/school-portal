import React, { useContext, useMemo } from "react";
import CustomTitle from "@/components/custom/CustomTitle";
import DataTable from "@/components/tables/DataTable";
import { Button, Stack } from "@mui/material";
import { EMPTY_IMAGES } from "@/config/images";
import { COURSE_LEVEL_COLUMNS } from "@/mockup/columns/sessionColumns";
import { UserContext } from "@/context/providers/UserProvider";
import useLevel from "@/components/hooks/useLevel";
import { useNavigate } from "react-router-dom";
import level_icon from "@/assets/images/header/level_ico.svg";

function CourseLevel() {
  const navigate = useNavigate();
  const { user } = useContext(UserContext);

  const { levelsOption, levelLoading, levelRefetch } = useLevel();

  const classLevel = useMemo(() => {
    return levelsOption?.filter((level) => {
      return level?.teacher?._id === user?.id;
    });
  }, [levelsOption]);

  const viewExams = (id) => navigate(`/course/level/${id}`);
  const viewAttendance = (id) => navigate(`/course/level/${id}/attendance`);

  const columns = [
    ...COURSE_LEVEL_COLUMNS,
    {
      field: null,
      title: "Action",
      render: ({ _id, type }) => (
        <Stack direction="row" spacing={2}>
          <Button
            variant="outlined"
            color="info"
            onClick={() => viewAttendance(_id, type)}
          >
            Attendance
          </Button>

          <Button
            variant="outlined"
            color="warning"
            onClick={() => viewExams(_id, type)}
          >
            Exams Details
          </Button>
        </Stack>
      ),
    },
  ];
  return (
    <>
      <CustomTitle
        title="Assigned Levels"
        subtitle="Track,manage and control assigned level activities"
        img={level_icon}
        color="primary.main"
      />

      <DataTable
        title="Levels"
        isPending={levelLoading}
        columns={columns}
        data={classLevel}
        search
        actions={[]}
        showRowShadow={false}
        addButtonImg={EMPTY_IMAGES.session}
        addButtonMessage="😑 No level available! Assign a new one!"
        handleRefresh={levelRefetch}
        options={{
          selection: false,
        }}
      />
    </>
  );
}

export default CourseLevel;
