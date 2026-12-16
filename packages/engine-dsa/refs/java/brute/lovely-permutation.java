import java.util.*;

class Solution {
    private int n, k, best;
    private int[] nums;
    private boolean[] used;

    private void place(int i, int cost) {
        if (i == n) {
            best = Math.min(best, cost);
            return;
        }
        for (int v = Math.max(0, i - k); v <= Math.min(n - 1, i + k); v++) {
            if (!used[v]) {
                used[v] = true;
                place(i + 1, cost + Math.abs(nums[i] - v));
                used[v] = false;
            }
        }
    }

    public int solve(int[] nums, int k) {
        this.nums = nums;
        this.k = k;
        this.n = nums.length;
        this.used = new boolean[n];
        this.best = Integer.MAX_VALUE;
        place(0, 0);
        return best;
    }
}
