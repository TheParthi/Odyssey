import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int n = nums1.length;
        long[] d = new long[n];
        for (int i = 0; i < n; i++) d[i] = (long) nums1[i] - nums2[i];
        Arrays.sort(d);
        long count = 0;
        for (int i = 0; i < n; i++) {
            int lo = i + 1, hi = n;
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (d[i] + d[mid] > 0) hi = mid; else lo = mid + 1;
            }
            count += n - lo;
        }
        return (int) count;
    }
}
