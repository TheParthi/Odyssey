import java.util.*;

class Solution {
    private int[] prices;

    private int best(int day, int own, int left) {
        if (day >= prices.length || left == 0) return 0;
        int skip = best(day + 1, own, left);
        if (own == 1) return Math.max(skip, prices[day] + best(day + 1, 0, left - 1));
        return Math.max(skip, -prices[day] + best(day + 1, 1, left));
    }

    public int solve(int[] prices, int k) {
        this.prices = prices;
        return best(0, 0, k);
    }
}
