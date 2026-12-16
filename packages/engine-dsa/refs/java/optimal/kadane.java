import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = nums[0], cur = 0;
        for (int x : nums) {
            cur = cur <= 0 ? x : cur + x;
            best = Math.max(best, cur);
        }
        return best;
    }
}
