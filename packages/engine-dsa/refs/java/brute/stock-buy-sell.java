import java.util.*;

class Solution {
    public int solve(int[] prices) {
        int best = 0;
        for (int buy = 0; buy < prices.length; buy++)
            for (int sell = buy + 1; sell < prices.length; sell++)
                best = Math.max(best, prices[sell] - prices[buy]);
        return best;
    }
}
