import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int odd = 0;
        for (int i = 0; i < k; i++) if (nums[i] % 2 != 0) odd++;
        int best = odd;
        for (int i = k; i < nums.length; i++) {
            if (nums[i] % 2 != 0) odd++;
            if (nums[i - k] % 2 != 0) odd--;
            best = Math.max(best, odd);
        }
        return best;
    }
}
