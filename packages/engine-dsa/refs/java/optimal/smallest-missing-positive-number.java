import java.util.*;

class Solution {
    public int solve(long[] nums) {
        long[] a = nums.clone();
        int n = a.length;
        for (int i = 0; i < n; i++) {
            while (a[i] >= 1 && a[i] <= n && a[(int) a[i] - 1] != a[i]) {
                int j = (int) a[i] - 1;
                long t = a[i]; a[i] = a[j]; a[j] = t;
            }
        }
        for (int i = 0; i < n; i++) if (a[i] != i + 1) return i + 1;
        return n + 1;
    }
}
