import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int n = nums.length;
        int[] vals = nums.clone();
        Arrays.sort(vals);
        int m = vals.length;
        int[] tree = new int[m + 1];
        int count = 0, seen = 0;
        for (int i = n - 1; i >= 0; i--) {
            int at = upper(vals, (long) nums[i] + k);
            int le = 0;
            for (int t = at; t > 0; t -= t & -t) le += tree[t];
            count += seen - le;
            for (int t = upper(vals, nums[i]); t <= m; t += t & -t) tree[t]++;
            seen++;
        }
        return count;
    }

    private static int upper(int[] a, long x) {
        int lo = 0, hi = a.length;
        while (lo < hi) { int mid = (lo + hi) >>> 1; if (a[mid] <= x) lo = mid + 1; else hi = mid; }
        return lo;
    }
}
