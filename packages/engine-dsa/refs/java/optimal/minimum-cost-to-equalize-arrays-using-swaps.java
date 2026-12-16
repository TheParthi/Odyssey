import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        Map<Integer, Integer> diff = new HashMap<>();
        for (int i = 0; i < nums1.length; i++) {
            diff.merge(nums1[i], 1, Integer::sum);
            diff.merge(nums2[i], -1, Integer::sum);
        }
        int cost = 0;
        for (int d : diff.values()) {
            if (d % 2 != 0) return -1;
            if (d > 0) cost += d / 2;
        }
        return cost;
    }
}
