import java.util.*;

class Solution {
    private List<int[]> res = new ArrayList<>();
    private List<Integer> path = new ArrayList<>();

    public int[][] solve(int n) {
        build(2, n);
        return res.toArray(new int[0][]);
    }

    private void build(int start, int rem) {
        for (int f = start; (long) f * f <= rem; f++) {
            if (rem % f != 0) continue;
            path.add(f);
            build(f, rem / f);
            int[] row = new int[path.size() + 1];
            for (int i = 0; i < path.size(); i++) row[i] = path.get(i);
            row[path.size()] = rem / f;
            res.add(row);
            path.remove(path.size() - 1);
        }
    }
}
