import java.util.*;

class Solution {
    public boolean[] solve(int[][] books) {
        List<int[]> events = new ArrayList<>(), overlaps = new ArrayList<>();
        boolean[] out = new boolean[books.length];
        outer:
        for (int q = 0; q < books.length; q++) {
            int start = books[q][0], end = books[q][1];
            for (int[] o : overlaps) if (Math.max(o[0], start) < Math.min(o[1], end)) { out[q] = false; continue outer; }
            for (int[] e : events) {
                int lo = Math.max(e[0], start), hi = Math.min(e[1], end);
                if (lo < hi) overlaps.add(new int[] {lo, hi});
            }
            events.add(new int[] {start, end});
            out[q] = true;
        }
        return out;
    }
}
