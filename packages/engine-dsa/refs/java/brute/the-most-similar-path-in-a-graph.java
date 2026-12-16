import java.util.*;

class Solution {
    int n, m, best; String[] names, target; List<List<Integer>> adj = new ArrayList<>();
    int[] path, bestPath; int len = 0;
    void walk(int cost) {
        if (len == m) {
            if (cost < best) { best = cost; bestPath = path.clone(); }
            return;
        }
        if (len == 0) {
            for (int c = 0; c < n; c++) { path[len++] = c; walk(cost + (names[c].equals(target[len - 1]) ? 0 : 1)); len--; }
        } else {
            for (int c : adj.get(path[len - 1])) { path[len++] = c; walk(cost + (names[c].equals(target[len - 1]) ? 0 : 1)); len--; }
        }
    }
    public int[] solve(int n, int[][] roads, String[] names, String[] target) {
        this.n = n; this.names = names; this.target = target; m = target.length;
        for (int v = 0; v < n; v++) adj.add(new ArrayList<>());
        for (int[] r : roads) { adj.get(r[0]).add(r[1]); adj.get(r[1]).add(r[0]); }
        for (List<Integer> l : adj) Collections.sort(l);
        best = m + 1; path = new int[m]; bestPath = new int[0];
        walk(0);
        return bestPath;
    }
}
