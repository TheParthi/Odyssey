import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int max = 0, total = 0;
        for (int x : nums) {
            max = Math.max(max, x);
            total += x;
        }
        for (int cap = max; cap <= total; cap++) {
            int parts = 1, sum = 0;
            for (int x : nums) {
                if (sum + x > cap) {
                    parts++;
                    sum = x;
                } else sum += x;
            }
            if (parts <= k) return cap;
        }
        return total;
    }
}
