import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int n = a.length;
        long sum = 0, minOddIn = -1, minEvenIn = -1, maxOddOut = -1, maxEvenOut = -1, best = -1;
        for (int t = 0; t < k; t++) {
            int v = a[n - 1 - t];
            sum += v;
            if (v % 2 == 1) minOddIn = v; else minEvenIn = v;
        }
        if (sum % 2 == 0) return (int) sum;
        for (int t = k; t < n; t++) {
            int v = a[n - 1 - t];
            if (v % 2 == 1 && maxOddOut == -1) maxOddOut = v;
            else if (v % 2 == 0 && maxEvenOut == -1) maxEvenOut = v;
        }
        if (maxEvenOut != -1) best = Math.max(best, sum - minOddIn + maxEvenOut);
        if (minEvenIn != -1 && maxOddOut != -1) best = Math.max(best, sum - minEvenIn + maxOddOut);
        return (int) best;
    }
}
