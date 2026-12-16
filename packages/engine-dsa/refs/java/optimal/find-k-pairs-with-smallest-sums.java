import java.util.*;

class Solution {
    public int[][] solve(int[] nums1, int[] nums2, int k) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : a[1] != b[1] ? a[1] - b[1] : a[2] - b[2]);
        for (int i = 0; i < nums1.length && i < k; i++) heap.add(new int[] { nums1[i] + nums2[0], i, 0 });
        int[][] out = new int[k][];
        for (int t = 0; t < k; t++) {
            int[] top = heap.poll();
            int i = top[1], j = top[2];
            out[t] = new int[] { nums1[i], nums2[j] };
            if (j + 1 < nums2.length) heap.add(new int[] { nums1[i] + nums2[j + 1], i, j + 1 });
        }
        return out;
    }
}
