class Solution {
    public int solve(int[] nums) {
        int[] a = nums.clone();
        int swaps = 0, lo = 0, hi = 0;
        for (int k = 1; k < a.length; k++) if (a[k] < a[lo]) lo = k;
        for (int k = lo; k > 0; k--) { int t = a[k]; a[k] = a[k - 1]; a[k - 1] = t; swaps++; }
        for (int k = 1; k < a.length; k++) if (a[k] >= a[hi]) hi = k;
        for (int k = hi; k < a.length - 1; k++) { int t = a[k]; a[k] = a[k + 1]; a[k + 1] = t; swaps++; }
        return swaps;
    }
}
