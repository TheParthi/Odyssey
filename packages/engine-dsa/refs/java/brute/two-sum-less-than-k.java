import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int best = -1;
        for (int i = 0; i < nums.length; i++)
            for (int j = i + 1; j < nums.length; j++) {
                int sum = nums[i] + nums[j];
                if (sum < k && sum > best) best = sum;
            }
        return best;
    }
}
