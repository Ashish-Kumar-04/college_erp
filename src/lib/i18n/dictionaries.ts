export type Locale = "en" | "hi";

export const dictionaries = {
  en: {
    appName: "SchoolOS",
    tagline: "Fast, zero-leak K-12 campus platform",
    nav: {
      overview: "Overview",
      academics: "Academics",
      students: "Students",
      admissions: "Admissions",
      staff: "Staff & Leaves",
      timetable: "Timetable",
      attendance: "Attendance",
      homework: "Homework",
      marks: "Marks",
      fees: "Fees",
      notices: "Notices",
      searchPlaceholder: "Search students, classes, actions...",
      signOut: "Sign out",
      signOutAll: "Sign out all devices",
    },
    admin: {
      title: "Admin Command Center",
      totalStudents: "Active Students",
      totalStaff: "Active Staff",
      todayAttendance: "Today's Attendance",
      feesCollected: "Fees Collected",
      feesPending: "Fees Pending",
      pendingAdmissions: "Pending Admissions",
      pendingLeaves: "Leave Requests",
    },
    common: {
      save: "Save",
      cancel: "Cancel",
      approve: "Approve",
      reject: "Reject",
      loading: "Loading...",
      noData: "Nothing here yet",
    },
  },
  hi: {
    appName: "स्कूलOS",
    tagline: "तेज़ और सुरक्षित K-12 स्कूल प्लेटफ़ॉर्म",
    nav: {
      overview: "सारांश",
      academics: "शैक्षणिक",
      students: "छात्र",
      admissions: "प्रवेश",
      staff: "स्टाफ़ व अवकाश",
      timetable: "समय-सारणी",
      attendance: "उपस्थिति",
      homework: "गृहकार्य",
      marks: "अंक",
      fees: "शुल्क",
      notices: "सूचनाएँ",
      searchPlaceholder: "छात्र, कक्षा या कार्य खोजें...",
      signOut: "लॉग आउट",
      signOutAll: "सभी डिवाइस से लॉग आउट",
    },
    admin: {
      title: "एडमिन कमांड सेंटर",
      totalStudents: "सक्रिय छात्र",
      totalStaff: "सक्रिय स्टाफ़",
      todayAttendance: "आज की उपस्थिति",
      feesCollected: "एकत्रित शुल्क",
      feesPending: "बकाया शुल्क",
      pendingAdmissions: "लंबित प्रवेश",
      pendingLeaves: "अवकाश अनुरोध",
    },
    common: {
      save: "सहेजें",
      cancel: "रद्द करें",
      approve: "स्वीकृत करें",
      reject: "अस्वीकार करें",
      loading: "लोड हो रहा है...",
      noData: "अभी कोई डेटा नहीं",
    },
  },
} as const;

export function getDictionary(locale: Locale = "en") {
  return dictionaries[locale] ?? dictionaries.en;
}
