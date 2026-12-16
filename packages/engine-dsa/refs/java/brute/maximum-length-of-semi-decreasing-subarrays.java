import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                if (nums[i] > nums[j]) best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
