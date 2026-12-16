import java.util.*;

class Solution {
    List<Integer>[] adj;
    int[] state;
    int dest;

    boolean walk(int x) {
        if (state[x] == 1) return false;
        if (state[x] == 2) return true;
        if (adj[x].isEmpty()) return x == dest;
        state[x] = 1;
        for (int y : adj[x]) if (!walk(y)) return false;
        state[x] = 2;
        return true;
    }

    public boolean solve(int n, int[][] edges, int source, int destination) {
        adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] e : edges) adj[e[0]].add(e[1]);
        state = new int[n];
        dest = destination;
        return walk(source);
    }
}
