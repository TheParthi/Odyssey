import java.util.*;

class Solution {
    public int solve(int[] prices) {
        int[][] after = new int[2][2 + 1];
        for (int day = prices.length - 1; day >= 0; day--) {
            int[][] cur = new int[2][2 + 1];
            for (int left = 1; left <= 2; left++) {
                cur[0][left] = Math.max(after[0][left], -prices[day] + after[1][left]);
                cur[1][left] = Math.max(after[1][left], prices[day] + after[0][left - 1]);
            }
            after = cur;
        }
        return after[0][2];
    }
}
