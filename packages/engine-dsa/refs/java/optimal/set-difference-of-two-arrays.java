import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2) {
        List<Integer> res = new ArrayList<>();
        int i = 0, j = 0;
        while (i < nums1.length || j < nums2.length) {
            long a = i < nums1.length ? nums1[i] : Long.MAX_VALUE;
            long b = j < nums2.length ? nums2[j] : Long.MAX_VALUE;
            long v = Math.min(a, b);
            if (a != b) res.add((int) v);
            while (i < nums1.length && nums1[i] == v) i++;
            while (j < nums2.length && nums2[j] == v) j++;
        }
        int[] r = new int[res.size()];
        for (int t = 0; t < r.length; t++) r[t] = res.get(t);
        return r;
    }
}
