import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        int[] out = new int[nums1.length + nums2.length];
        int len = 0, i = 0, j = 0;
        while (i < nums1.length || j < nums2.length) {
            int next;
            if (j >= nums2.length || (i < nums1.length && nums1[i] <= nums2[j])) next = nums1[i++];
            else next = nums2[j++];
            if (len == 0 || out[len - 1] != next) out[len++] = next;
        }
        return Arrays.copyOf(out, len);
    }
}
