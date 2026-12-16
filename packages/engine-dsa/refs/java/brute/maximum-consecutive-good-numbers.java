import java.util.*;

class Solution {
    public int solve(int[] nums, int[] goodNumbers) {
        Set<Integer> good = new HashSet<>();
        for (int g : goodNumbers) good.add(g);
        int best = 0, n = nums.length;
        for (int i = 0; i < n; i++) {
            int j = i;
            while (j < n && good.contains(nums[j])) j++;
            best = Math.max(best, j - i);
        }
        return best;
    }
}
