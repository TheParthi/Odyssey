import java.util.*;

class Solution {
    public int[] solve(int[] count, int[] upgrade, int[] sell, int[] money) {
        int[] ans = new int[count.length];
        for (int i = 0; i < count.length; i++) {
            long budget = money[i] + (long) count[i] * sell[i];
            long x = budget / ((long) upgrade[i] + sell[i]);
            ans[i] = (int) Math.min(count[i], x);
        }
        return ans;
    }
}
