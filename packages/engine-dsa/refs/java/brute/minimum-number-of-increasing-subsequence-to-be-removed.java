import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int[] len = new int[n];
        Arrays.fill(len, 1);
        int best = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < i; j++) {
                if (nums[j] >= nums[i] && len[j] + 1 > len[i]) len[i] = len[j] + 1;
            }
            best = Math.max(best, len[i]);
        }
        return best;
    }
}
