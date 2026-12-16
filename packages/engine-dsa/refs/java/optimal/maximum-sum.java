import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long total = 0, run = 0, bestMid = 0;
        for (int x : nums) {
            total += x;
            run = Math.max(0, run + x);
            bestMid = Math.max(bestMid, run);
        }
        return (int) (2 * bestMid - total);
    }
}
