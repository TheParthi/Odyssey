import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int n = a.length;
        long best = 0;
        boolean have = false;
        for (int k = 0; k <= 5; k++) {
            long p = 1;
            for (int i = 0; i < k; i++) p *= a[i];
            for (int i = n - 1; i >= n - (5 - k); i--) p *= a[i];
            if (!have || p > best) {
                best = p;
                have = true;
            }
        }
        return (int) best;
    }
}
