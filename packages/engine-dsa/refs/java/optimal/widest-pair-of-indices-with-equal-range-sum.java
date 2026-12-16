import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        Map<Long, Integer> first = new HashMap<>();
        first.put(0L, -1);
        long pre = 0;
        int best = 0;
        for (int j = 0; j < nums1.length; j++) {
            pre += nums1[j] - nums2[j];
            Integer f = first.get(pre);
            if (f != null) best = Math.max(best, j - f);
            else first.put(pre, j);
        }
        return best;
    }
}
