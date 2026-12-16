class Solution {
    public int solve(int[] nums, int k) {
        int[] a = nums.clone();
        int lo = 0, hi = a.length - 1, want = k - 1;
        while (true) {
            int pivot = a[hi], s = lo;
            for (int j = lo; j < hi; j++) {
                if (a[j] > pivot) {
                    int t = a[s]; a[s] = a[j]; a[j] = t;
                    s++;
                }
            }
            int t = a[s]; a[s] = a[hi]; a[hi] = t;
            if (s == want) return a[s];
            if (s < want) lo = s + 1;
            else hi = s - 1;
        }
    }
}
