import java.util.*;

class Solution {
    int[] a, buckets; int target;
    boolean place(int idx) {
        if (idx == a.length) return true;
        for (int b = 0; b < buckets.length; b++) {
            if (b > 0 && buckets[b] == buckets[b - 1]) continue;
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
        int total = 0;
        for (int x : nums) total += x;
        if (total % k != 0) return false;
        target = total / k;
        a = nums.clone();
        Arrays.sort(a);
        for (int i = 0, j = a.length - 1; i < j; i++, j--) { int t = a[i]; a[i] = a[j]; a[j] = t; }
        if (a[0] > target) return false;
        buckets = new int[k];
        return place(0);
    }
}
