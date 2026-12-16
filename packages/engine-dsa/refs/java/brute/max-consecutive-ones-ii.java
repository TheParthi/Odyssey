import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            int zeros = 0;
            for (int j = i; j < nums.length; j++) {
                if (nums[j] == 0) zeros++;
                if (zeros > 1) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
