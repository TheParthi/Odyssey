import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        Map<Integer, Deque<Integer>> where = new HashMap<>();
        for (int j = nums2.length - 1; j >= 0; j--)
            where.computeIfAbsent(nums2[j], x -> new ArrayDeque<>()).push(j);
        int[] out = new int[nums1.length];
        for (int i = 0; i < nums1.length; i++) out[i] = where.get(nums1[i]).pop();
        return out;
    }
}
