import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        int[] out = new int[Math.min(nums1.length, nums2.length)];
        int len = 0, i = 0, j = 0;
        while (i < nums1.length && j < nums2.length) {
            if (nums1[i] < nums2[j]) i++;
            else if (nums1[i] > nums2[j]) j++;
            else { out[len++] = nums1[i]; i++; j++; }
        }
        return Arrays.copyOf(out, len);
    }
}
