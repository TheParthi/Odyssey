import java.util.*;

class Solution {
    int[] next;

    int find(int x) {
        int root = x;
        while (next[root] != root) root = next[root];
        while (next[x] != root) { int up = next[x]; next[x] = root; x = up; }
        return root;
    }

    public int[] solve(int n, Op[] ops) {
        next = new int[n + 2];
        for (int i = 0; i < n + 2; i++) next[i] = i;
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("leave")) next[o.a1] = o.a1 + 1;
            else { int y = find(o.a1); out.add(y > n ? -1 : y); }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
