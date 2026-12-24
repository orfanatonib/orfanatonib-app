import { Chip } from "@mui/material";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import { EventCategory } from "../types";

interface AttendanceCategoryBadgeProps {
  category: EventCategory;
}

export default function AttendanceCategoryBadge({
  category,
}: AttendanceCategoryBadgeProps) {
  const isVisit = category === EventCategory.VISIT;
  return (
    <Chip
      size="small"
      icon={
        isVisit ? (
          <HomeOutlined sx={{ fontSize: "15px !important" }} />
        ) : (
          <GroupsOutlined sx={{ fontSize: "15px !important" }} />
        )
      }
      label={isVisit ? "Visita" : "Reunião"}
      sx={{
        fontWeight: 700,
        borderRadius: 1.5,
        bgcolor: isVisit ? "#e8f4f1" : "#eef2ff",
        color: isVisit ? "#115e59" : "#3730a3",
        border: "1px solid",
        borderColor: isVisit ? "#99f6e4" : "#c7d2fe",
        "& .MuiChip-icon": {
          color: "inherit",
        },
      }}
    />
  );
}
