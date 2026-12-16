import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        boolean[] used = new boolean[nums2.length];
        List<Integer> out = new ArrayList<>();
        for (int x : nums1)
            for (int j = 0; j < nums2.length; j++)
                if (!used[j] && x == nums2[j]) {
                    out.add(x);
                    used[j] = true;
                    break;
                }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
