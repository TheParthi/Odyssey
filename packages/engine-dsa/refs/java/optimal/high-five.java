import java.util.*;

class Solution {
    public int[][] solve(int[][] items) {
        TreeMap<Integer, PriorityQueue<Integer>> heaps = new TreeMap<>();
        for (int[] e : items) {
            PriorityQueue<Integer> h = heaps.computeIfAbsent(e[0], z -> new PriorityQueue<>());
            h.add(e[1]);
            if (h.size() > 5) h.poll();
        }
        int[][] out = new int[heaps.size()][];
        int i = 0;
        for (Map.Entry<Integer, PriorityQueue<Integer>> en : heaps.entrySet()) {
            int s = 0;
            for (int v : en.getValue()) s += v;
            out[i++] = new int[] { en.getKey(), Math.floorDiv(s, 5) };
        }
        return out;
    }
}
