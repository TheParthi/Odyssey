import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int m, int[] nums2, int n) {
        int[] a = nums1.length >= m + n ? nums1 : Arrays.copyOf(nums1, m + n);
        for (int j = 0; j < n; j++) a[m + j] = nums2[j];
        Arrays.sort(a);
        return a;
    }
}
