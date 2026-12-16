import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long cap = 1;
        for (int x : nums) cap += x;
        long[] right = new long[n];
        Arrays.fill(right, 1);
        for (int i = n - 2; i >= 0; i--) right[i] = Math.min(cap, right[i + 1] * nums[i + 1]);
        long left = 0;
        for (int i = 0; i < n; i++) {
            if (left == right[i]) return i;
            left += nums[i];
        }
        return -1;
    }
}
