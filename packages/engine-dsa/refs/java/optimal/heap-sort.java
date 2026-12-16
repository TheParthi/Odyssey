class Solution {
    private int[] a;

    private void sink(int i, int size) {
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, m = i;
            if (l < size && a[l] > a[m]) m = l;
            if (r < size && a[r] > a[m]) m = r;
            if (m == i) return;
            int t = a[m]; a[m] = a[i]; a[i] = t;
            i = m;
        }
    }

    public int[] solve(int[] nums) {
        a = nums.clone();
        for (int s = a.length / 2 - 1; s >= 0; s--) sink(s, a.length);
        for (int end = a.length - 1; end > 0; end--) {
            int t = a[0]; a[0] = a[end]; a[end] = t;
            sink(0, end);
        }
        return a;
    }
}
