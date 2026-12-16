import java.util.*;

class Solution {
    private long go(List<int[]> cur) {
        if (cur.size() == 1) return 0;
        long best = Long.MAX_VALUE;
        for (int i = 0; i < cur.size(); i++) {
            for (int j = i + 1; j < cur.size(); j++) {
                int[] a = cur.get(i);
                int[] b = cur.get(j);
                long cost = (long) a.length + b.length + Math.abs((long) a[(a.length - 1) >> 1] - b[(b.length - 1) >> 1]);
                int[] merged = new int[a.length + b.length];
                System.arraycopy(a, 0, merged, 0, a.length);
                System.arraycopy(b, 0, merged, a.length, b.length);
                Arrays.sort(merged);
                List<int[]> rest = new ArrayList<>();
                for (int k = 0; k < cur.size(); k++) if (k != i && k != j) rest.add(cur.get(k));
                rest.add(merged);
                best = Math.min(best, cost + go(rest));
            }
        }
        return best;
    }

    public int solve(int[][] lists) {
        return (int) go(new ArrayList<>(Arrays.asList(lists)));
    }
}
