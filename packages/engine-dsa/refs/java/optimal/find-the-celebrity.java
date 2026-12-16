class Solution {
    public int solve(int[][] graph) {
        int n = graph.length, cand = 0;
        for (int i = 1; i < n; i++) if (graph[cand][i] == 1) cand = i;
        for (int i = 0; i < n; i++) {
            if (i == cand) continue;
            if (graph[cand][i] == 1 || graph[i][cand] != 1) return -1;
        }
        return cand;
    }
}
