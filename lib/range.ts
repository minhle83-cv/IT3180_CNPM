import { month, shiftMonth } from "./finance";
export const sixMonths = () => shiftMonth(month(), -5) + "-01";
