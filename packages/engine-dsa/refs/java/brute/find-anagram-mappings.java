import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        boolean[] used = new boolean[nums2.length];
        int[] out = new int[nums1.length];
        for (int i = 0; i < nums1.length; i++) {
            for (int j = 0; j < nums2.length; j++) {
                if (!used[j] && nums2[j] == nums1[i]) {
                    used[j] = true;
                    out[i] = j;
                    break;
                }
            }
        }
        return out;
    }
}
