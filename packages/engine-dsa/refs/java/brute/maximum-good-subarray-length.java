import java.util.*;

class Solution {
    public int solve(int[] nums, int[] badNumbers) {
        Set<Integer> bad = new HashSet<>();
        for (int b : badNumbers) bad.add(b);
        int best = 0, n = nums.length;
        for (int i = 0; i < n; i++) {
            Set<Integer> seen = new HashSet<>();
            for (int j = i; j < n; j++) {
                if (bad.contains(nums[j])) seen.add(nums[j]);
                if (seen.size() == badNumbers.length) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
