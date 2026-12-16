import java.util.*;

class Solution {
    private int[] prices;
    private int fee;

    private int best(int day, int own) {
        if (day >= prices.length) return 0;
        int skip = best(day + 1, own);
        if (own == 1) return Math.max(skip, prices[day] - fee + best(day + 1, 0));
        return Math.max(skip, -prices[day] + best(day + 1, 1));
    }

    public int solve(int[] prices, int fee) {
        this.prices = prices;
        this.fee = fee;
        return best(0, 0);
    }
}
