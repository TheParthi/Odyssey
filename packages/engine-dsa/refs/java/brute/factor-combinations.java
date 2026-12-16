import java.util.*;

class Solution {
    List<int[]> res = new ArrayList<>();
    List<Integer> path = new ArrayList<>();
    void build(int start, int rem) {
        for (int f = start; f <= rem; f++) {
            if (rem % f != 0) continue;
            path.add(f);
            if (f == rem) {
                if (path.size() >= 2) {
                    int[] row = new int[path.size()];
                    for (int i = 0; i < row.length; i++) row[i] = path.get(i);
                    res.add(row);
                }
            } else build(f, rem / f);
            path.remove(path.size() - 1);
        }
    }
    public int[][] solve(int n) { build(2, n); return res.toArray(new int[0][]); }
}
