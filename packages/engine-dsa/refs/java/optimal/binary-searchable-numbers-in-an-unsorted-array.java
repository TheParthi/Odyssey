import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        boolean[] ok = new boolean[n];
        Arrays.fill(ok, true);
        long maxLeft = Long.MIN_VALUE;
        for (int i = 0; i < n; i++) {
            if (nums[i] < maxLeft) ok[i] = false;
            maxLeft = Math.max(maxLeft, nums[i]);
        }
        long minRight = Long.MAX_VALUE;
        int count = 0;
        for (int i = n - 1; i >= 0; i--) {
            if (nums[i] > minRight) ok[i] = false;
            minRight = Math.min(minRight, nums[i]);
            if (ok[i]) count++;
        }
        return count;
    }
}
