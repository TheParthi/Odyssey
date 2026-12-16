import java.util.*;

class Solution {
    public int solve(int[] prices) {
        long best = 0;
        for (int i = 0; i < prices.length; i++) {
            int last = i;
            long score = prices[i];
            for (int j = i + 1; j < prices.length; j++) {
                if ((long) prices[j] - prices[last] == j - last) {
                    score += prices[j];
                    last = j;
                }
            }
            best = Math.max(best, score);
        }
        return (int) best;
    }
}
