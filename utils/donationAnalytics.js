import { collections } from "../config/database.js";

export const ANALYTICS_PERIODS = ["daily", "weekly", "monthly"];

const TIMEZONE = "Asia/Dhaka";
const DHAKA_OFFSET = 6 * 60 * 60 * 1000;

const getPeriodStart = (period, date) => {
    const localDate = new Date(date.getTime() + DHAKA_OFFSET);
    localDate.setUTCHours(0, 0, 0, 0);
    if (period === "weekly") localDate.setUTCDate(localDate.getUTCDate() - (localDate.getUTCDay() + 6) % 7);
    if (period === "monthly") localDate.setUTCDate(1);
    return localDate;
};

const shiftPeriod = (date, period, amount) => {
    const result = new Date(date);
    if (period === "monthly") result.setUTCMonth(result.getUTCMonth() + amount);
    else result.setUTCDate(result.getUTCDate() + amount * (period === "weekly" ? 7 : 1));
    return result;
};

const getDateKey = date => date.toISOString().slice(0, 10);

const getPeriodLabel = (date, period) => new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    ...(period === "monthly" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" })
}).format(date);

export const getDonationAnalytics = async period => {
    const bucketCount = period === "daily" ? 7 : period === "weekly" ? 8 : 6;
    const unit = period === "daily" ? "day" : period === "weekly" ? "week" : "month";
    const currentPeriod = getPeriodStart(period, new Date());
    const firstPeriod = shiftPeriod(currentPeriod, period, -(bucketCount - 1));
    const nextPeriod = shiftPeriod(currentPeriod, period, 1);
    const startDate = new Date(firstPeriod.getTime() - DHAKA_OFFSET);
    const endDate = new Date(nextPeriod.getTime() - DHAKA_OFFSET);

    const results = await collections.donationRequests.aggregate([
        { $match: { createdAt: { $gte: startDate, $lt: endDate } } },
        {
            $group: {
                _id: {
                    $dateTrunc: {
                        date: "$createdAt",
                        unit,
                        timezone: TIMEZONE,
                        ...(period === "weekly" ? { startOfWeek: "monday" } : {})
                    }
                },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]).toArray();

    const counts = new Map(results.map(result => [getDateKey(new Date(result._id.getTime() + DHAKA_OFFSET)), result.count]));
    const points = Array.from({ length: bucketCount }, (_, index) => {
        const date = shiftPeriod(firstPeriod, period, index);
        const key = getDateKey(date);
        return { date: key, label: getPeriodLabel(date, period), count: counts.get(key) ?? 0 };
    });

    return {
        period,
        timezone: TIMEZONE,
        points,
        totalRequests: points.reduce((total, point) => total + point.count, 0)
    };
};