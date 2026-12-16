import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        long[] a = new long[nums.length];
        for (int i = 0; i < nums.length; i++) a[i] = nums[i];
        Arrays.sort(a);
        int[] out = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            long lowV = (long) nums[i] - k, highV = (long) nums[i] + k;
            int lo = 0, hi = a.length;
            while (lo < hi) { int mid = (lo + hi) / 2; if (a[mid] < lowV) lo = mid + 1; else hi = mid; }
            int left = lo;
            hi = a.length;
            while (lo < hi) { int mid = (lo + hi) / 2; if (a[mid] <= highV) lo = mid + 1; else hi = mid; }
            out[i] = lo - left;
        }
        return out;
    }
}
