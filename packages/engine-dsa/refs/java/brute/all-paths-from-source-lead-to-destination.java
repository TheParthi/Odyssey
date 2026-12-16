import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private boolean[] onPath;
    private int destination;

    public boolean solve(int n, int[][] edges, int source, int destination) {
        this.destination = destination;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        onPath = new boolean[n];
        return walk(source);
    }

    private boolean walk(int x) {
        if (adj.get(x).isEmpty()) return x == destination;
        if (onPath[x]) return false;
        onPath[x] = true;
        for (int y : adj.get(x)) if (!walk(y)) return false;
        onPath[x] = false;
        return true;
    }
}
