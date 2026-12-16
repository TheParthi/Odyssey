import java.util.*;

class Solution {
    private int[] prices;

    private int best(int day, int own) {
        if (day >= prices.length) return 0;
        int skip = best(day + 1, own);
        if (own == 1) return Math.max(skip, prices[day] + best(day + 2, 0));
        return Math.max(skip, -prices[day] + best(day + 1, 1));
    }

    public int solve(int[] prices) {
        this.prices = prices;
        return best(0, 0);
    }
}
