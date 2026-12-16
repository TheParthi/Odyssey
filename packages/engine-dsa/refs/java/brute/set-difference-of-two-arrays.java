import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        List<Integer> result = new ArrayList<>();
        for (int x : nums1) {
            if (!contains(nums2, x) && !result.contains(x)) result.add(x);
        }
        for (int y : nums2) {
            if (!contains(nums1, y) && !result.contains(y)) result.add(y);
        }
        Collections.sort(result);
        int[] res = new int[result.size()];
        for (int i = 0; i < res.length; i++) res[i] = result.get(i);
        return res;
    }

    private boolean contains(int[] a, int v) {
        for (int x : a) if (x == v) return true;
        return false;
    }
}
