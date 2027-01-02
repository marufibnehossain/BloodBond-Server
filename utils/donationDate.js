export const isValidDonationDateTime = (date, time) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
    const calendarDate = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== date) return false;
    const donationDateTime = new Date(`${date}T${time}:00+06:00`);
    return !Number.isNaN(donationDateTime.getTime()) && donationDateTime.getTime() > Date.now();
};