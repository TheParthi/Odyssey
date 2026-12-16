import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            int len = 0;
            while (i + len < nums.length && nums[i + len] == 1) len++;
            best = Math.max(best, len);
        }
        return best;
    }
}
