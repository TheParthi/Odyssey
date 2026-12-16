import java.util.*;

class Solution {
    public int solve(int[] prices) {
        int free1 = 0, free2 = 0, own1 = 0;
        for (int day = prices.length - 1; day >= 0; day--) {
            int free = Math.max(free1, -prices[day] + own1);
            int own = Math.max(own1, prices[day] + free2);
            free2 = free1;
            free1 = free;
            own1 = own;
        }
        return free1;
    }
}
