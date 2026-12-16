import java.util.*;

class Solution {
    public int solve(int[] nums) {
        return Math.min(cycleCost(nums, 0), cycleCost(nums, 1));
    }

    private int cycleCost(int[] nums, int s) {
        int n = nums.length, total = 0;
        boolean[] seen = new boolean[n];
        for (int i = 0; i < n; i++) {
            if (seen[i] || nums[i] == (i + s) % n) continue;
            int len = 0, k = i;
            boolean hasHole = false;
            while (!seen[k]) {
                seen[k] = true;
                hasHole = hasHole || nums[k] == 0;
                len++;
                k = (nums[k] - s + n) % n;
            }
            total += hasHole ? len - 1 : len + 1;
        }
        return total;
    }
}
