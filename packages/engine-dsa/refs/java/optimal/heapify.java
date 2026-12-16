class Solution {
    public int[] solve(int[] nums, int ind, int val) {
        int[] a = nums.clone();
        a[ind] = val;
        int i = ind;
        while (i > 0 && a[(i - 1) / 2] > a[i]) {
            int p = (i - 1) / 2;
            int t = a[p]; a[p] = a[i]; a[i] = t;
            i = p;
        }
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, m = i;
            if (l < a.length && a[l] < a[m]) m = l;
            if (r < a.length && a[r] < a[m]) m = r;
            if (m == i) break;
            int t = a[m]; a[m] = a[i]; a[i] = t;
            i = m;
        }
        return a;
    }
}
