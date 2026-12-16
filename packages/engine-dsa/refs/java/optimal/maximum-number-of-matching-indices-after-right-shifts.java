import java.util.*;

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        int n = nums1.length;
        Map<Integer, List<Integer>> where = new HashMap<>();
        for (int j = 0; j < n; j++) where.computeIfAbsent(nums2[j], x -> new ArrayList<>()).add(j);
        int[] votes = new int[Math.max(n, 1)];
        int best = 0;
        for (int i = 0; i < n; i++) {
            List<Integer> js = where.get(nums1[i]);
            if (js == null) continue;
            for (int j : js) {
                int shift = (j - i + n) % n;
                best = Math.max(best, ++votes[shift]);
            }
        }
        return best;
    }
}
