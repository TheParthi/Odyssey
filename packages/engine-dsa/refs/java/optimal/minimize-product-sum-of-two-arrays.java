import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int[] a = nums1.clone(), b = nums2.clone();
        Arrays.sort(a);
        Arrays.sort(b);
        long total = 0;
        int n = a.length;
        for (int i = 0; i < n; i++) total += (long) a[i] * b[n - 1 - i];
        return (int) total;
    }
}
