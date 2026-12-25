import ForumOutlined from "@mui/icons-material/ForumOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import LightbulbOutlined from "@mui/icons-material/LightbulbOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";
import HomeWorkOutlined from "@mui/icons-material/HomeWorkOutlined";
import AutoAwesomeOutlined from "@mui/icons-material/AutoAwesomeOutlined";
import AccessAlarmOutlined from "@mui/icons-material/AccessAlarmOutlined";
import StarOutline from "@mui/icons-material/StarOutline";
import { InboxNotificationSource as Source } from "./types";
export const sourceIcons = {
  [Source.PUBLIC_INTERACTION]: {
    Icon: GroupsOutlined,
    color: "#2166a2",
    bg: "#e7f2ff",
  },
  [Source.EVENTS]: {
    Icon: CalendarMonthOutlined,
    color: "#087862",
    bg: "#def6ee",
  },
  [Source.CONTENT_MODERATION]: {
    Icon: LightbulbOutlined,
    color: "#996100",
    bg: "#fff1c9",
  },
  [Source.SHELTER_OPERATION]: {
    Icon: HomeWorkOutlined,
    color: "#347347",
    bg: "#e6f5e7",
  },
  [Source.FEED_MODERATION]: {
    Icon: ForumOutlined,
    color: "#7350bd",
    bg: "#f0eafe",
  },
  [Source.COMMUNICATION]: {
    Icon: StarOutline,
    color: "#aa4e28",
    bg: "#ffece1",
  },
  [Source.REMINDERS]: {
    Icon: AccessAlarmOutlined,
    color: "#9c4c32",
    bg: "#ffefe9",
  },
  [Source.ORFANATO_STUDIO]: {
    Icon: AutoAwesomeOutlined,
    color: "#944079",
    bg: "#fbeaf6",
  },
  [Source.CLUBINHO_LESSONS]: {
    Icon: AutoAwesomeOutlined,
    color: "#944079",
    bg: "#fbeaf6",
  },
};
