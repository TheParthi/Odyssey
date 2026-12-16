import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int best = 0;
        for (int i = 1; i <= nums.length - k; i++) if (nums[i] > nums[best]) best = i;
        return Arrays.copyOfRange(nums, best, best + k);
    }
}
