import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int best = -1;
        for (int i = 0; i < nums.length; i++) {
            Set<Integer> seen = new HashSet<>();
            int sum = 0;
            for (int j = i; j < nums.length; j++) {
                if (!seen.contains(nums[j])) {
                    seen.add(nums[j]);
                    sum += nums[j];
                }
                if (sum >= k) {
                    if (best == -1 || j - i + 1 < best) best = j - i + 1;
                    break;
                }
            }
        }
        return best;
    }
}
