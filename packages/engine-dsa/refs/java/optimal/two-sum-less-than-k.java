import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int lo = 0, hi = a.length - 1, best = -1;
        while (lo < hi) {
            int sum = a[lo] + a[hi];
            if (sum < k) {
                best = Math.max(best, sum);
                lo++;
            } else {
                hi--;
            }
        }
        return best;
    }
}
