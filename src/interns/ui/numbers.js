// The server's numbers in observer reports. Nothing is calculated here.
export const numbersText = (n = {}) => `Check-ins: ${n.checkIns ?? 0}, ${n.hours ?? 0} h, uploaded: ${n.uploads ?? 0}, tasks done: ${n.tasksDone ?? 0}, KRA: ${n.kra ?? "n/a"}`;
