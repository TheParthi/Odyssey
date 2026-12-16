import java.util.*;

class Solution {
    public int[] solve(int[][] lists) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        int hi = Integer.MIN_VALUE;
        for (int r = 0; r < lists.length; r++) { heap.add(new int[] { lists[r][0], r, 0 }); hi = Math.max(hi, lists[r][0]); }
        int ba = 0, bb = 0; boolean has = false;
        while (true) {
            int[] top = heap.poll();
            int lo = top[0];
            if (!has || hi - lo < bb - ba) { ba = lo; bb = hi; has = true; }
            int r = top[1], i = top[2] + 1;
            if (i == lists[r].length) break;
            heap.add(new int[] { lists[r][i], r, i });
            hi = Math.max(hi, lists[r][i]);
        }
        return new int[] { ba, bb };
    }
}
