import java.util.*;

class Solution {
    public int[][] solve(int[] nums1, int[] nums2, int k) {
        int n2 = nums2.length;
        PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Long.compare(b[0], a[0]) : Long.compare(b[1], a[1]));
        for (int i = 0; i < nums1.length; i++)
            for (int j = 0; j < n2; j++) {
                long[] item = {(long) nums1[i] + nums2[j], (long) i * n2 + j};
                if (heap.size() < k) heap.add(item);
                else if (item[0] < heap.peek()[0] || (item[0] == heap.peek()[0] && item[1] < heap.peek()[1])) { heap.poll(); heap.add(item); }
            }
        int m = heap.size();
        int[][] out = new int[m][];
        for (int t = m - 1; t >= 0; t--) {
            long[] item = heap.poll();
            out[t] = new int[]{nums1[(int) (item[1] / n2)], nums2[(int) (item[1] % n2)]};
        }
        return out;
    }
}
