import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int best = 0;
        for (int s = 1; s + k <= nums.length; s++)
            for (int t = 0; t < k; t++)
                if (nums[s + t] != nums[best + t]) { if (nums[s + t] > nums[best + t]) best = s; break; }
        return Arrays.copyOfRange(nums, best, best + k);
    }
}
