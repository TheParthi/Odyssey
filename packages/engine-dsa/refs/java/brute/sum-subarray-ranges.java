import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long total = 0;
        for (int i = 0; i < nums.length; i++) {
            long low = nums[i], high = nums[i];
            for (int j = i; j < nums.length; j++) {
                low = Math.min(low, nums[j]);
                high = Math.max(high, nums[j]);
                total += high - low;
            }
        }
        return (int) total;
    }
}
