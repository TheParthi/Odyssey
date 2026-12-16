import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int best = -1;
        for (int i = 0; i < nums1.length; i++) {
            for (int j = 0; j < nums2.length; j++) {
                if (nums1[i] == nums2[j] && (best == -1 || i + j < best)) best = i + j;
            }
        }
        return best;
    }
}
