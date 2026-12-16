import java.util.*;

class Solution {
    private int[] a;

    private int best(int i, int j) {
        if (i > j) return 0;
        int most = 0;
        for (int k = i; k <= j; k++) most = Math.max(most, a[i - 1] * a[k] * a[j + 1] + best(i, k - 1) + best(k + 1, j));
        return most;
    }

    public int solve(int[] nums) {
        int n = nums.length;
        a = new int[n + 2];
        a[0] = a[n + 1] = 1;
        for (int i = 0; i < n; i++) a[i + 1] = nums[i];
        return best(1, n);
    }
}
