import java.util.*;

class Solution {
    public int[] solve(int[][] books) {
        TreeMap<Integer, Integer> delta = new TreeMap<>();
        int[] out = new int[books.length];
        for (int q = 0; q < books.length; q++) {
            delta.merge(books[q][0], 1, Integer::sum);
            delta.merge(books[q][1], -1, Integer::sum);
            int live = 0, best = 0;
            for (int v : delta.values()) { live += v; best = Math.max(best, live); }
            out[q] = best;
        }
        return out;
    }
}
