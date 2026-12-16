import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int total = 0;
        for (int x : nums) total += x;
        int half = total / 2;
        boolean[] can = new boolean[half + 1];
        can[0] = true;
        for (int x : nums) {
            for (int t = half; t >= x; t--) can[t] = can[t] || can[t - x];
        }
        int low = half;
        while (!can[low]) low--;
        return total - 2 * low;
    }
}
