import java.util.*;

class Solution {
    public int[] solve(int[] nums1, int[] nums2, int k) {
        int[] a = nums1.clone(), b = nums2.clone();
        Arrays.sort(a);
        Arrays.sort(b);
        int n = a.length, m = b.length;
        // indices count from the largest element
        PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(y[0], x[0]));
        Set<Long> seen = new HashSet<>();
        heap.add(new int[]{a[n - 1] + b[m - 1], 0, 0});
        seen.add(0L);
        int[] out = new int[k];
        for (int w = 0; w < k; w++) {
            int[] top = heap.poll();
            out[w] = top[0];
            int i = top[1], j = top[2];
            int[][] nexts = {{i + 1, j}, {i, j + 1}};
            for (int[] nx : nexts) {
                int x = nx[0], y = nx[1];
                long key = (long) x * m + y;
                if (x < n && y < m && seen.add(key)) {
                    heap.add(new int[]{a[n - 1 - x] + b[m - 1 - y], x, y});
                }
            }
        }
        return out;
    }
}
