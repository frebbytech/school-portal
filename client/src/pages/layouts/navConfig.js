import AddCircleRounded from "@mui/icons-material/AddCircleRounded";
import AnnouncementRounded from "@mui/icons-material/AnnouncementRounded";
import ArticleRounded from "@mui/icons-material/ArticleRounded";
import BarChartRounded from "@mui/icons-material/BarChartRounded";
import BookRounded from "@mui/icons-material/BookRounded";
import DataThresholdingRounded from "@mui/icons-material/DataThresholdingRounded";
import DescriptionRounded from "@mui/icons-material/DescriptionRounded";
import EventBusyRounded from "@mui/icons-material/EventBusyRounded";
import EventRounded from "@mui/icons-material/EventRounded";
import Groups3 from "@mui/icons-material/Groups3";
import GridViewRounded from "@mui/icons-material/GridViewRounded";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import HouseRounded from "@mui/icons-material/HouseRounded";
import ImportExportRounded from "@mui/icons-material/ImportExportRounded";
import InfoRounded from "@mui/icons-material/InfoRounded";
import ListAltSharp from "@mui/icons-material/ListAltSharp";
import LocalLibraryRounded from "@mui/icons-material/LocalLibraryRounded";
import NumbersSharp from "@mui/icons-material/NumbersSharp";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import PeopleAltRounded from "@mui/icons-material/PeopleAltRounded";
import Person3Rounded from "@mui/icons-material/Person3Rounded";
import SettingsRounded from "@mui/icons-material/SettingsRounded";
import SmsRounded from "@mui/icons-material/SmsRounded";
import TrendingUpRounded from "@mui/icons-material/TrendingUpRounded";
import { SCHOOL_PERMISSION as P, USER_ROLE } from "@/mockup/columns/sessionColumns";

// ----------------------------------------------------------------------
// The one list of menu entries. The desktop sidebar, the phone menu and the page search (Ctrl+K)
// all read it, so they can never disagree about what a person may open.
//
// An entry is { title, to, icon, permission?, children? }. `permission` is a school module that must
// be switched on; `children` are the sub-pages of a group. `icon` is a component, not an element.
// The API enforces access again on every request, so hiding an entry is never the only protection.

const item = (title, to, icon, extra = {}) => ({ title, to, icon, ...extra });

const ADMIN_SECTIONS = [
  { key: "overview", heading: "Overview", items: [item("Dashboard", "/", GridViewRounded)] },
  {
    key: "school",
    heading: "School",
    items: [
      item("Sessions", "/session", ArticleRounded),
      item("Departments & Houses", "/departments-houses", HouseRounded, { permission: P.DEPARTMENTS_HOUSES }),
      item("Levels", "/level", ListAltSharp),
      item("Promotion", "/promotion", TrendingUpRounded),
      item("Absence Reasons", "/attendance-report", EventBusyRounded),
      item("Subjects & Grades", "/subject", NumbersSharp),
    ],
  },
  {
    key: "people",
    heading: "People and fees",
    items: [
      item("Students", "/student", LocalLibraryRounded, {
        children: [
          item("Dashboard", "/student", BarChartRounded),
          item("All Students", "/student/view", ListAltSharp),
          item("New Student", "/student/new", AddCircleRounded),
        ],
      }),
      item("Teachers", "/teacher", Groups3, {
        children: [
          item("All Teachers", "/teacher", PeopleAltRounded),
          item("Assigned Levels", "/teacher/levels", ListAltSharp),
          item("Assigned Courses", "/teacher/courses", BookRounded),
        ],
      }),
      item("School Fees", "/fee", PaymentsRounded, {
        permission: P.SCHOOL_FEES,
        children: [
          item("Dashboard", "/fee", BarChartRounded),
          item("New Fees", "/fee/new", AddCircleRounded),
          item("Make Payments", "/fee/payment", BookRounded),
          item("Fees History", "/fee/history", HistoryRounded),
        ],
      }),
      item("Examination Portal", "/examination", DataThresholdingRounded),
    ],
  },
  {
    key: "communication",
    heading: "Communication",
    items: [
      item("Data Uploads", "/uploads", ImportExportRounded, { permission: P.DATA_UPLOADS }),
      item("Messages", "/messages", SmsRounded, { permission: P.MESSAGES }),
      item("Events", "/events", EventRounded, { permission: P.EVENTS }),
      item("Announcements", "/announcements", AnnouncementRounded, { permission: P.ANNOUNCEMENTS }),
    ],
  },
  {
    key: "account",
    heading: "Account",
    items: [
      item("Users", "/users", PeopleAltRounded, { permission: P.USERS }),
      item("Profile", "/profile", Person3Rounded),
      item("Settings", "/settings", SettingsRounded),
    ],
  },
];

const TEACHER_SECTIONS = [
  { key: "overview", heading: "Overview", items: [item("Dashboard", "/", GridViewRounded)] },
  {
    key: "teaching",
    heading: "Teaching",
    items: [
      item("Manage Students", "/course", LocalLibraryRounded, {
        children: [
          item("Overview", "/course", BarChartRounded),
          item("Levels", "/course/level", ListAltSharp),
          item("Courses", "/course/assign", BookRounded),
        ],
      }),
      item("Absence Reasons", "/attendance-report", EventBusyRounded),
    ],
  },
  {
    key: "communication",
    heading: "Communication",
    items: [
      item("Events", "/events", EventRounded, { permission: P.EVENTS }),
      item("Announcements", "/announcements", AnnouncementRounded, { permission: P.ANNOUNCEMENTS }),
    ],
  },
  { key: "account", heading: "Account", items: [item("Profile", "/profile", PeopleAltRounded)] },
];

// Both roles get these, after their own sections.
const COMMON_SECTIONS = [
  {
    key: "more",
    heading: "More",
    items: [
      item("Notes Board", "/notes", DescriptionRounded, { permission: P.NOTES_BOARD }),
      item("About", "/about", InfoRounded),
    ],
  },
];

const allowed = (entry, permissions) => !entry.permission || (permissions || []).includes(entry.permission);

// The sections a person sees: their role's entries, minus modules the school has not switched on,
// and without any section left empty.
export function buildNav({ role, permissions } = {}) {
  const own = role === USER_ROLE.ADMIN ? ADMIN_SECTIONS : role === USER_ROLE.TEACHER ? TEACHER_SECTIONS : [];
  return [...own, ...COMMON_SECTIONS]
    .map((section) => ({
      ...section,
      items: section.items
        .filter((entry) => allowed(entry, permissions))
        .map((entry) => (entry.children ? { ...entry, children: entry.children.filter((c) => allowed(c, permissions)) } : entry)),
    }))
    .filter((section) => section.items.length > 0);
}

// Every page a person can jump to, flattened: a group's sub-pages read "Group › Page".
export function flattenNav(sections) {
  const out = [];
  for (const section of sections) {
    for (const entry of section.items) {
      if (entry.children?.length) {
        for (const child of entry.children) {
          out.push({ title: `${entry.title} › ${child.title}`, to: child.to, icon: child.icon, section: section.heading });
        }
      } else {
        out.push({ title: entry.title, to: entry.to, icon: entry.icon, section: section.heading });
      }
    }
  }
  return out;
}

// Case-insensitive search over titles. Every word typed must appear somewhere in the title or its
// section, so "fee pay" finds "School Fees › Make Payments". An empty query lists everything.
export function searchNav(pages, query) {
  const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return pages;
  return pages.filter((page) => {
    const haystack = `${page.title} ${page.section}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

// Is a menu entry the current page? `/` only matches itself; other entries also match sub-pages.
export function isCurrent(pathname, to) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}
