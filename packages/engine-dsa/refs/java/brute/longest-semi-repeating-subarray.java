import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int best = 0, n = nums.length;
        for (int i = 0; i < n; i++) {
            Map<Integer, Integer> count = new HashMap<>();
            int rep = 0;
            for (int j = i; j < n; j++) {
                int c = count.getOrDefault(nums[j], 0) + 1;
                count.put(nums[j], c);
                if (c == 2) rep++;
                if (rep > k) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
