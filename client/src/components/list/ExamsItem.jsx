import React from "react";
const ExamsItem = ({ item }) => {
  return (
    <>
      <tr>
        <td
          width="26%"
          style={{
            textAlign: "left",
            paddingLeft: "2px",
            fontSize: "12px",
            fontWeight: "bolder",
          }}
        >
          {item.subject === "INFORMATION AND COMMUNICATION TECHNOLOGY"
            ? "I.C.T"
            : item.subject === "RELIGIOUS AND MORAL EDUCATION"
            ? "R.M.E"
            : item?.subject}
        </td>
        <td width="15%" style={{ fontSize: "12px" }}>
          {item.classScore}
        </td>
        <td width="15%" style={{ fontSize: "12px" }}>
          {item.examsScore}
        </td>
        <td
          width="14%"
          style={{ color: "var(--error, #b72338)", fontSize: "12px", fontWeight: "bold" }}
        >
          {item.totalScore}
        </td>
        <td
          width="10%"
          style={{ color: "green", fontSize: "12px", fontWeight: "bold" }}
        >
          {item.position}
        </td>
        <td width="10%" style={{ fontSize: "12px" }}>
          {item.grade}
        </td>
        <td
          width="20%"
          style={{ color: "green", fontSize: "12px", fontWeight: "bold" }}
        >
          {item.remarks}
        </td>
      </tr>
    </>
  );
};

export default ExamsItem;
