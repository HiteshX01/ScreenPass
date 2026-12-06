// Seat tier pricing: extra cost added on top of the show's base price (lowest -> highest).
// Keep in sync with server/utils/seatPricing.js.
export const SEAT_TIERS = [
    { name: "Silver", label: "Silver (Front)", rows: ["A", "B"], extra: 0 },
    { name: "Gold", label: "Gold (Classic)", rows: ["C", "D", "E", "F"], extra: 50 },
    { name: "Platinum", label: "Platinum (Prime)", rows: ["G", "H", "I", "J"], extra: 100 },
    { name: "Recliner", label: "Recliner (Back Luxury)", rows: ["R"], extra: 200 },
];

export const getSeatTier = (seatId) => {
    const row = typeof seatId === "string" ? seatId.charAt(0).toUpperCase() : "";
    return SEAT_TIERS.find((tier) => tier.rows.includes(row)) || SEAT_TIERS[0];
};

export const getSeatPrice = (basePrice, seatId) => {
    return Number(basePrice || 0) + getSeatTier(seatId).extra;
};

export const calculateSeatsTotal = (basePrice, seats) => {
    return seats.reduce((sum, seatId) => sum + getSeatPrice(basePrice, seatId), 0);
};
