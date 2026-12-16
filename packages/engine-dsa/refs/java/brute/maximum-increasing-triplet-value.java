import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int best = 0;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                for (int k = j + 1; k < n; k++)
                    if (nums[i] < nums[j] && nums[j] < nums[k])
                        best = Math.max(best, nums[i] - nums[j] + nums[k]);
        return best;
    }
}
