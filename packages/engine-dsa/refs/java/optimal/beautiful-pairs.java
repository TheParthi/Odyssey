import java.util.*;

class Solution {
    private int[][] pts;

    private static boolean beats(int[] u, int[] w) {
        return u[0] < w[0] || (u[0] == w[0] && (u[1] < w[1] || (u[1] == w[1] && u[2] < w[2])));
    }

    private int[] rec(int lo, int hi) {
        if (hi - lo <= 1) return new int[] { 1000000, -1, -1 };
        int mid = (lo + hi) >> 1;
        int midX = pts[mid][0];
        int[] best = rec(lo, mid);
        int[] right = rec(mid, hi);
        if (beats(right, best)) best = right;
        List<int[]> strip = new ArrayList<>();
        for (int k = lo; k < hi; k++) if (Math.abs(pts[k][0] - midX) <= best[0]) strip.add(pts[k]);
        strip.sort((s, t) -> s[1] - t[1]);
        for (int a = 0; a < strip.size(); a++) {
            for (int b = a + 1; b < strip.size(); b++) {
                int[] A = strip.get(a), B = strip.get(b);
                if (B[1] - A[1] > best[0]) break;
                int d = Math.abs(A[0] - B[0]) + B[1] - A[1];
                int[] cand = { d, Math.min(A[2], B[2]), Math.max(A[2], B[2]) };
                if (beats(cand, best)) best = cand;
            }
        }
        return best;
    }

    public int[] solve(int[] nums1, int[] nums2) {
        int n = nums1.length;
        Map<Long, Integer> seen = new HashMap<>();
        int[] dup = null;
        for (int j = 0; j < n; j++) {
            long key = (long) nums1[j] * 1000003L + nums2[j];
            Integer i = seen.get(key);
            if (i != null) {
                if (dup == null || i < dup[0]) dup = new int[] { i, j };
            } else seen.put(key, j);
        }
        if (dup != null) return dup;
        pts = new int[n][];
        for (int k = 0; k < n; k++) pts[k] = new int[] { nums1[k], nums2[k], k };
        Arrays.sort(pts, (s, t) -> s[0] - t[0]);
        int[] res = rec(0, n);
        return new int[] { res[1], res[2] };
    }
}
