import java.util.*;

class Solution {
    private int n;
    private List<List<int[]>> out;
    private List<List<Integer>> back;
    private boolean[] fromStart, toEnd, used;
    private long best;
    private boolean haveBest, unbounded;

    public int solve(int n, int[][] tunnels) {
        this.n = n;
        out = new ArrayList<>();
        back = new ArrayList<>();
        for (int v = 0; v <= n; v++) {
            out.add(new ArrayList<>());
            back.add(new ArrayList<>());
        }
        for (int[] t : tunnels) {
            out.get(t[0]).add(new int[] {t[1], t[2]});
            back.get(t[1]).add(t[0]);
        }
        fromStart = new boolean[n + 1];
        toEnd = new boolean[n + 1];
        used = new boolean[n + 1];
        forward(1);
        backward(n);
        haveBest = false;
        unbounded = false;
        paths(1, 0);
        for (int s = 1; s <= n; s++) {
            if (fromStart[s] && toEnd[s]) cycles(s, s, 0);
        }
        if (unbounded) return -1;
        return (int) best;
    }

    private void forward(int u) {
        fromStart[u] = true;
        for (int[] e : out.get(u)) if (!fromStart[e[0]]) forward(e[0]);
    }

    private void backward(int v) {
        toEnd[v] = true;
        for (int u : back.get(v)) if (!toEnd[u]) backward(u);
    }

    private void paths(int u, long score) {
        if (u == n) {
            if (!haveBest || score > best) {
                best = score;
                haveBest = true;
            }
            return;
        }
        used[u] = true;
        for (int[] e : out.get(u)) if (!used[e[0]]) paths(e[0], score + e[1]);
        used[u] = false;
    }

    private void cycles(int s, int u, long score) {
        used[u] = true;
        for (int[] e : out.get(u)) {
            int v = e[0];
            if (v == s && score + e[1] > 0) unbounded = true;
            if (v > s && !used[v]) cycles(s, v, score + e[1]);
        }
        used[u] = false;
    }
}
