import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        int total = 0;
        for (int x : nums) total += x;
        if (total % 2 == 1) return false;
        int half = total / 2;
        boolean[] can = new boolean[half + 1];
        can[0] = true;
        for (int x : nums) {
            for (int t = half; t >= x; t--) can[t] = can[t] || can[t - x];
        }
        return can[half];
    }
}
