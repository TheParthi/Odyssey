import java.util.*;

class Solution {
    public int solve(int[] prices, int[] profits) {
        int n = prices.length;
        int best = -1;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                for (int k = j + 1; k < n; k++)
                    if (prices[i] < prices[j] && prices[j] < prices[k])
                        best = Math.max(best, profits[i] + profits[j] + profits[k]);
        return best;
    }
}
