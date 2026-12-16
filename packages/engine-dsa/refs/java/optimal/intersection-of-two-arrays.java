import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        Set<Integer> left = new HashSet<>();
        for (int x : nums1) left.add(x);
        List<Integer> res = new ArrayList<>();
        for (int x : nums2) if (left.remove(x)) res.add(x);
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
