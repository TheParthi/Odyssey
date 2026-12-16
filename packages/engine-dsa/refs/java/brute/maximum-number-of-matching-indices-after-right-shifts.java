import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int n = nums1.length;
        int[] cur = nums1.clone();
        int best = 0;
        for (int shift = 0; shift < n; shift++) {
            int match = 0;
            for (int i = 0; i < n; i++) {
                if (cur[i] == nums2[i]) {
                    match++;
                }
            }
            best = Math.max(best, match);
            int[] next = new int[n];
            next[0] = cur[n - 1];
            for (int i = 0; i < n - 1; i++) {
                next[i + 1] = cur[i];
            }
            cur = next;
        }
        return best;
    }
}
