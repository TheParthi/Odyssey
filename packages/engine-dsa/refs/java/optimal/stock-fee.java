import java.util.*;

class Solution {
    public int solve(int[] prices, int fee) {
        int free = 0, own = 0;
        for (int day = prices.length - 1; day >= 0; day--) {
            int newFree = Math.max(free, -prices[day] + own);
            int newOwn = Math.max(own, prices[day] - fee + free);
            free = newFree;
            own = newOwn;
        }
        return free;
    }
}
