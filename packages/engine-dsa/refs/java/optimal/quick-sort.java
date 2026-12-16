import java.util.*;

class Solution {
    private int[] a;

    public int[] solve(int[] nums) {
        a = nums.clone();
        sort(0, a.length - 1);
        return a;
    }

    private void sort(int lo, int hi) {
        if (lo >= hi) return;
        int pivot = a[hi];
        int p = lo;
        for (int k = lo; k < hi; k++) {
            if (a[k] < pivot) {
                int t = a[k]; a[k] = a[p]; a[p] = t;
                p++;
            }
        }
        int t = a[p]; a[p] = a[hi]; a[hi] = t;
        sort(lo, p - 1);
        sort(p + 1, hi);
    }
}
