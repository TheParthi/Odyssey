import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int best = 0;
        for (int i = 0; i < nums1.length; i++) {
            long gap = 0;
            for (int j = i; j < nums1.length; j++) {
                gap += nums1[j] - nums2[j];
                if (gap == 0 && j - i + 1 > best) {
                    best = j - i + 1;
                }
            }
        }
        return best;
    }
}
