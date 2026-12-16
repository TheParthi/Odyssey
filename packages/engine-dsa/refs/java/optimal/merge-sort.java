import java.util.*;

class Solution {
    private int[] a, buf;

    public int[] solve(int[] nums) {
        a = nums.clone();
        buf = new int[a.length];
        sort(0, a.length);
        return a;
    }

    private void sort(int lo, int hi) {
        if (hi - lo <= 1) return;
        int mid = (lo + hi) / 2;
        sort(lo, mid);
        sort(mid, hi);
        int i = lo, j = mid;
        for (int k = lo; k < hi; k++) {
            buf[k] = (j >= hi || (i < mid && a[i] <= a[j])) ? a[i++] : a[j++];
        }
        for (int k = lo; k < hi; k++) a[k] = buf[k];
    }
}
