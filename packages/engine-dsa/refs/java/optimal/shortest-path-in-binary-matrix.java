class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        if (grid[0][0] == 1 || grid[n - 1][n - 1] == 1) return -1;
        int[][] dirs = { { -1, -1 }, { -1, 0 }, { -1, 1 }, { 0, -1 }, { 0, 1 }, { 1, -1 }, { 1, 0 }, { 1, 1 } };
        int[][] dist = new int[n][n];
        dist[0][0] = 1;
        int[] q = new int[n * n];
        int head = 0, tail = 0;
        q[tail++] = 0;
        while (head < tail) {
            int r = q[head] / n, c = q[head] % n;
            head++;
            if (r == n - 1 && c == n - 1) return dist[r][c];
            for (int[] d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (nr >= 0 && nc >= 0 && nr < n && nc < n && grid[nr][nc] == 0 && dist[nr][nc] == 0) {
                    dist[nr][nc] = dist[r][c] + 1;
                    q[tail++] = nr * n + nc;
                }
            }
        }
        return -1;
    }
}
