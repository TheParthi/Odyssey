import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = nums[0];
        for (int i = 1; i < nums.length; i++) if (nums[i] > best) best = nums[i];
        return best;
    }
}
