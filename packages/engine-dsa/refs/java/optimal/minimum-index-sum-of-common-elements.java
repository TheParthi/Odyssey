import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        Map<Integer, Integer> first = new HashMap<>();
        for (int j = 0; j < nums2.length; j++) first.putIfAbsent(nums2[j], j);
        int best = -1;
        for (int i = 0; i < nums1.length; i++) {
            Integer j = first.get(nums1[i]);
            if (j != null) {
                int sum = i + j;
                if (best == -1 || sum < best) best = sum;
            }
        }
        return best;
    }
}
