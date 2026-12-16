import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        long[] pre = new long[n + 1];
        for (int k = 0; k < n; k++) pre[k + 1] = pre[k] + nums[k];
        int ops = 0, start = 0;
        long maxPre = Long.MIN_VALUE;
        for (int i = 2; i < n; i++) {
            if (i - 2 >= start) maxPre = Math.max(maxPre, pre[i - 2]);
            if (maxPre >= pre[i + 1]) { ops++; start = i + 1; maxPre = Long.MIN_VALUE; }
        }
        return ops;
    }
}
