class Solution {
    int[] a, buckets; int target;
    boolean place(int idx) {
        if (idx == a.length) return true;
        for (int b = 0; b < buckets.length; b++) {
            if (buckets[b] + a[idx] <= target) {
                buckets[b] += a[idx];
                boolean done = place(idx + 1);
                buckets[b] -= a[idx];
                if (done) return true;
            }
        }
        return false;
    }
    public boolean solve(int[] nums, int k) {
        int total = 0, mx = 0;
        for (int x : nums) { total += x; mx = Math.max(mx, x); }
        if (total % k != 0) return false;
        target = total / k;
        if (mx > target) return false;
        a = nums; buckets = new int[k];
        return place(0);
    }
}
