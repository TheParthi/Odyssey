import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long score = 0;
        int top = 0;
        for (int j = nums.length - 1; j >= 1; j--) {
            top = Math.max(top, nums[j]);
            score += top;
        }
        return (int) score;
    }
}
