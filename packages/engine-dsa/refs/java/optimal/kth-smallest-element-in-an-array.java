class Solution {
    public int solve(int[] nums, int k) {
        int[] a = nums.clone();
        int want = k - 1, lo = 0, hi = a.length - 1;
        while (lo < hi) {
            int mid = (lo + hi) >> 1;
            int t = a[mid]; a[mid] = a[hi]; a[hi] = t;
            int pivot = a[hi], store = lo;
            for (int j = lo; j < hi; j++) {
                if (a[j] < pivot) { t = a[store]; a[store] = a[j]; a[j] = t; store++; }
            }
            t = a[store]; a[store] = a[hi]; a[hi] = t;
            if (store == want) return a[store];
            else if (store < want) lo = store + 1;
            else hi = store - 1;
        }
        return a[lo];
    }
}
