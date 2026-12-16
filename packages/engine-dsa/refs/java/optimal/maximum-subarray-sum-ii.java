import java.util.*;

class Solution {
    public long solve(int[] nums, int a, int b) {
        int n = nums.length;
        long[] pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
        int[] dq = new int[n + 1];
        int head = 0, tail = 0;
        long best = Long.MIN_VALUE;
        for (int j = a; j <= n; j++) {
            int s = j - a;
            while (tail > head && pre[dq[tail - 1]] >= pre[s]) tail--;
            dq[tail++] = s;
            while (dq[head] < j - b) head++;
            best = Math.max(best, pre[j] - pre[dq[head]]);
        }
        return best;
    }
}
