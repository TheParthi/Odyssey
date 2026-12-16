import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long total = 0;
        for (int x : nums) total += x;
        long prefix = 0, best = Long.MIN_VALUE;
        for (int x : nums) {
            prefix += x;
            long suffix = total - prefix + x;
            best = Math.max(best, Math.max(prefix, suffix));
        }
        return (int) best;
    }
}
