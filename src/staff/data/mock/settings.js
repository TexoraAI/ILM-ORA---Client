// One settings object. Super admin screens change these later.
export const SETTINGS = {
  discount: { executive: 10, manager: 20, superAdmin: 40 }, // above superAdmin is blocked
  callAttempts: 5,
  callSpacingDays: [1, 2], // then the last value repeats
  workDays: [1, 2, 3, 4, 5, 6], // Monday to Saturday
  workStart: "10:30",
  workEnd: "19:30",
  renewalReminderDays: 7,
  slaHours: { Urgent: 2, High: 8, Normal: 24 },
  plans: ["Starter", "Growth"], // sample data; screens read this list
};
