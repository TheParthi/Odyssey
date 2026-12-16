import java.util.*;

class Solution {
    public int[] solve(int[][] arr) {
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        int total = 0;
        for (int r = 0; r < arr.length; r++) {
            total += arr[r].length;
            if (arr[r].length > 0) heap.add(new int[] { arr[r][0], r, 0 });
        }
        int[] out = new int[total];
        int i = 0;
        while (!heap.isEmpty()) {
            int[] t = heap.poll();
            out[i++] = t[0];
            if (t[2] + 1 < arr[t[1]].length) heap.add(new int[] { arr[t[1]][t[2] + 1], t[1], t[2] + 1 });
        }
        return out;
    }
}
