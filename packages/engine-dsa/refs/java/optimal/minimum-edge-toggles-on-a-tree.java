import java.util.*;

class Solution {
    List<int[]>[] adj;
    List<Integer> chosen = new ArrayList<>();
    String start, target;

    @SuppressWarnings("unchecked")
    public int[] solve(int n, int[][] edges, String start, String target) {
        this.start = start;
        this.target = target;
        adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int e = 0; e < edges.length; e++) {
            adj[edges[e][0]].add(new int[] { edges[e][1], e });
            adj[edges[e][1]].add(new int[] { edges[e][0], e });
        }
        int rest = odd(0, -1);
        if (rest == 1) return new int[] { -1 };
        Collections.sort(chosen);
        int[] out = new int[chosen.size()];
        for (int i = 0; i < out.length; i++) out[i] = chosen.get(i);
        return out;
    }

    int odd(int x, int from) {
        int need = start.charAt(x) == target.charAt(x) ? 0 : 1;
        for (int[] ye : adj[x]) {
            if (ye[0] != from) {
                int sub = odd(ye[0], x);
                if (sub == 1) chosen.add(ye[1]);
                need ^= sub;
            }
        }
        return need;
    }
}
