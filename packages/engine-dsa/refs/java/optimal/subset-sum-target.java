import java.util.*;

class Solution {
    public boolean solve(int[] nums, int target) {
        boolean[] can = new boolean[target + 1];
        can[0] = true;
        for (int x : nums) {
            for (int t = target; t >= x; t--) can[t] = can[t] || can[t - x];
        }
        return can[target];
    }
}
