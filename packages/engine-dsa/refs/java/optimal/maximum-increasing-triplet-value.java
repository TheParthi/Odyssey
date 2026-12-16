import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int[] right = nums.clone();
        for (int k = n - 2; k >= 0; k--) right[k] = Math.max(right[k], right[k + 1]);
        TreeSet<Integer> left = new TreeSet<>();
        int best = 0;
        for (int j = 0; j < n - 1; j++) {
            Integer a = left.lower(nums[j]);
            if (a != null && right[j + 1] > nums[j]) best = Math.max(best, a - nums[j] + right[j + 1]);
            left.add(nums[j]);
        }
        return best;
    }
}
