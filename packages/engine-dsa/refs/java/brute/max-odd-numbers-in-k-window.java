import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int best = 0;
        for (int s = 0; s + k <= nums.length; s++) {
            int odd = 0;
            for (int i = s; i < s + k; i++) if (nums[i] % 2 != 0) odd++;
            best = Math.max(best, odd);
        }
        return best;
    }
}
