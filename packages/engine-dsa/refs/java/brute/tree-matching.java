class Solution {
    private int[][] edges;
    private boolean[] used;
    private int best;

    public int solve(int n, int[][] edges) {
        this.edges = edges;
        used = new boolean[n];
        best = 0;
        pick(0, 0);
        return best;
    }

    private void pick(int i, int count) {
        if (i == edges.length) {
            best = Math.max(best, count);
            return;
        }
        pick(i + 1, count);
        int a = edges[i][0], b = edges[i][1];
        if (!used[a] && !used[b]) {
            used[a] = true;
            used[b] = true;
            pick(i + 1, count + 1);
            used[a] = false;
            used[b] = false;
        }
    }
}
