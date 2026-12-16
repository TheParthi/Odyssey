import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        for (int x : nums) if (x == 0) return 1;
        int count = 1;
        long cur = nums[0];
        for (int i = 1; i < nums.length; i++) {
            if (cur * nums[i] <= k) cur = cur * nums[i];
            else {
                cur = nums[i];
                count++;
            }
        }
        return count;
    }
}
