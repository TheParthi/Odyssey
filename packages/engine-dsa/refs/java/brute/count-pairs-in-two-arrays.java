import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int count = 0;
        for (int i = 0; i < nums1.length; i++) {
            for (int j = i + 1; j < nums1.length; j++) {
                if (nums1[i] + nums1[j] > nums2[i] + nums2[j]) {
                    count++;
                }
            }
        }
        return count;
    }
}
