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
        int i = lo, j = mid;
        for (int k = lo; k < hi; k++) {
            if (j >= hi || (i < mid && a[i] <= a[j])) buf[k] = a[i++];
            else { count += mid - i; buf[k] = a[j++]; }
        }
        for (int k = lo; k < hi; k++) a[k] = buf[k];
        return count;
    }
}
