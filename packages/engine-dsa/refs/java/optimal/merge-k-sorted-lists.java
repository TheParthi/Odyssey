import java.util.*;

class Solution {
    public int[] solve(int[][] lists) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
        int total = 0;
        for (int li = 0; li < lists.length; li++) {
            total += lists[li].length;
            if (lists[li].length > 0) heap.add(new int[]{lists[li][0], li, 0});
        }
        int[] out = new int[total];
        int w = 0;
        while (!heap.isEmpty()) {
            int[] top = heap.poll();
            out[w++] = top[0];
            int li = top[1], pos = top[2];
            if (pos + 1 < lists[li].length) heap.add(new int[]{lists[li][pos + 1], li, pos + 1});
        }
        return out;
    }
}
