import java.util.*;

class Solution {
    public int solve(int[] prices) {
        Map<Integer, Long> sumByKey = new HashMap<>();
        long best = 0;
        for (int i = 0; i < prices.length; i++) {
            long total = sumByKey.merge(prices[i] - i, (long) prices[i], Long::sum);
            best = Math.max(best, total);
        }
        return (int) best;
    }
}
