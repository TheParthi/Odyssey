import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        Set<Integer> inA = new LinkedHashSet<>();
        for (int x : nums1) inA.add(x);
        Set<Integer> inB = new LinkedHashSet<>();
        for (int x : nums2) inB.add(x);
        List<Integer> result = new ArrayList<>();
        for (int x : inA) if (!inB.contains(x)) result.add(x);
        for (int x : inB) if (!inA.contains(x)) result.add(x);
        Collections.sort(result);
        int[] res = new int[result.size()];
        for (int i = 0; i < res.length; i++) res[i] = result.get(i);
        return res;
    }
}
