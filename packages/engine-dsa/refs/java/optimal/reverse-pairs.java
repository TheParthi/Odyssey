import java.util.*;

class Solution {
    private int[] a, buf;

    public int solve(int[] nums) {
        a = nums.clone();
        buf = new int[a.length];
        return (int) sort(0, a.length);
    }

    private long sort(int lo, int hi) {
        if (hi - lo <= 1) return 0;
        int mid = (lo + hi) / 2;
        long count = sort(lo, mid) + sort(mid, hi);
        int j = mid;
        for (int i = lo; i < mid; i++) {
            while (j < hi && a[i] > 2L * a[j]) j++;
            count += j - mid;
        }
        int p = lo, q = mid;
        for (int k = lo; k < hi; k++) {
            buf[k] = (q >= hi || (p < mid && a[p] <= a[q])) ? a[p++] : a[q++];
        }
        for (int k = lo; k < hi; k++) a[k] = buf[k];
        return count;
    }
}
