import java.util.*;

class Solution {
    public int[][] solve(int[] nums1, int[] nums2, int k) {
        List<long[]> pairs = new ArrayList<>();
        for (int i = 0; i < nums1.length; i++)
            for (int j = 0; j < nums2.length; j++) pairs.add(new long[]{(long) nums1[i] + nums2[j], i, j});
        pairs.sort((a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : a[1] != b[1] ? Long.compare(a[1], b[1]) : Long.compare(a[2], b[2]));
        int m = Math.min(k, pairs.size());
        int[][] out = new int[m][];
        for (int t = 0; t < m; t++) out[t] = new int[]{nums1[(int) pairs.get(t)[1]], nums2[(int) pairs.get(t)[2]]};
        return out;
    }
}
