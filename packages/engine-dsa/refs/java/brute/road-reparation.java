class Solution {
    public long solve(int n, int[][] roads) {
        boolean[] inTree = new boolean[n + 1];
        long[] dist = new long[n + 1];
        java.util.Arrays.fill(dist, -1);
        dist[1] = 0;
        long total = 0;
        for (int round = 0; round < n; round++) {
            int pick = -1;
            for (int c = 1; c <= n; c++) {
                if (!inTree[c] && dist[c] >= 0 && (pick == -1 || dist[c] < dist[pick])) pick = c;
            }
            if (pick == -1) return -1;
            inTree[pick] = true;
            total += dist[pick];
            for (int[] r : roads) {
                int a = r[0], b = r[1], w = r[2];
                if (a == pick && !inTree[b] && (dist[b] < 0 || w < dist[b])) dist[b] = w;
                else if (b == pick && !inTree[a] && (dist[a] < 0 || w < dist[a])) dist[a] = w;
            }
        }
        return total;
    }
}
