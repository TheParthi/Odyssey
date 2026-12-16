import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        List<Integer> out = new ArrayList<>();
        for (int x : nums1) if (!out.contains(x)) out.add(x);
        for (int x : nums2) if (!out.contains(x)) out.add(x);
        Collections.sort(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
