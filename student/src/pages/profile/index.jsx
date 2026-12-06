import QueryError from "@/components/QueryError";
import { getStudent } from "@/api/studentAPI";
import CustomTitle from "@/components/custom/CustomTitle";
import ProfileSkeleton from "@/components/skeleton/ProfileSkeleton";
import StudentProfile from "@/components/tabs/student/StudentProfile";
import { useAuth } from "@/context/AuthProvider";
import { Container } from "@mui/material";
import student_ico from "../../assets/images/header/student_ico.svg";
import { useQuery } from "@tanstack/react-query";
import React from "react";

const Profile = () => {
  const { user } = useAuth();

  const {
    data: student,
    isPending,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["student-profile", user?._id],
    queryFn: () => getStudent(user?._id),
    enabled: !!user?._id,
  });

  if (isPending || isLoading) {
    return <ProfileSkeleton />;
  }

  if (isError) {
    return (
      <Container sx={{ p: 0 }}>
        <QueryError error={error} onRetry={refetch} what="your profile" />
      </Container>
    );
  }

  return (
    <Container sx={{ p: 0 }}>
      <CustomTitle
        title="Profile Details"
        subtitle="Here you can view and edit your profile information."
        img={student_ico}
        color="primary.main"
      />

      {/* Add your profile details here */}
      <StudentProfile
        levelName={"1"}
        parents={student?.parents}
        student={student?.profile}
        medical={student?.medical}
      />
    </Container>
  );
};

export default Profile;
