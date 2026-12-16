import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length, sp = 0, best = 0;
        int[] st = new int[n];
        for (int i = 0; i < n; i++) if (sp == 0 || nums[i] > nums[st[sp - 1]]) st[sp++] = i;
        for (int j = n - 1; j >= 0; j--)
            while (sp > 0 && nums[st[sp - 1]] > nums[j]) { best = Math.max(best, j - st[sp - 1] + 1); sp--; }
        return best;
    }
}
