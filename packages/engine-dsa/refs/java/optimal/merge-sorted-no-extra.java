import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int m, int[] nums2, int n) {
        int i = m - 1, j = n - 1, w = m + n - 1;
        while (j >= 0) {
            if (i >= 0 && nums1[i] > nums2[j]) nums1[w] = nums1[i--];
            else nums1[w] = nums2[j--];
            w--;
        }
        return nums1;
    }
}
