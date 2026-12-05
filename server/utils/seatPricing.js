// Seat tier pricing: extra cost added on top of the show's base price (lowest -> highest).
// Keep in sync with client/src/lib/seatPricing.js.
export const SEAT_TIERS = [
    { name: "Silver", rows: ["A", "B"], extra: 0 },
    { name: "Gold", rows: ["C", "D", "E", "F"], extra: 50 },
    { name: "Platinum", rows: ["G", "H", "I", "J"], extra: 100 },
    { name: "Recliner", rows: ["R"], extra: 200 },
];

export const getSeatTier = (seatId) => {
    const row = typeof seatId === "string" ? seatId.charAt(0).toUpperCase() : "";
    return SEAT_TIERS.find((tier) => tier.rows.includes(row)) || SEAT_TIERS[0];
};

export const calculateSeatsTotal = (basePrice, seats) => {
    return seats.reduce((sum, seatId) => sum + basePrice + getSeatTier(seatId).extra, 0);
};
