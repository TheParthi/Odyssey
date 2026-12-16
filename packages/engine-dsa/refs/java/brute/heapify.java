import java.util.*;

class Solution {
    public int[] solve(int[] nums, int ind, int val) {
        int[] a = nums.clone();
        a[ind] = val;
        int n = a.length;
        for (int s = (n >> 1) - 1; s >= 0; s--) {
            int i = s;
            while (true) {
                int l = 2 * i + 1, r = 2 * i + 2, m = i;
                if (l < n && a[l] < a[m]) m = l;
                if (r < n && a[r] < a[m]) m = r;
                if (m == i) break;
                int t = a[m]; a[m] = a[i]; a[i] = t;
                i = m;
            }
        }
        return a;
    }
}
