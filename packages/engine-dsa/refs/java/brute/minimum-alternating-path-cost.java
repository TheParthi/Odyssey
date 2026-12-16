class Solution {
    public int solve(int m, int n) {
        int size = m * n;
        long[] dist = new long[2 * size];
        boolean[] done = new boolean[2 * size];
        java.util.Arrays.fill(dist, -1);
        dist[0] = 1;
        while (true) {
            int best = -1;
            for (int s = 0; s < 2 * size; s++) {
                if (!done[s] && dist[s] >= 0 && (best == -1 || dist[s] < dist[best])) best = s;
            }
            if (best == -1) return -1;
            done[best] = true;
            int cell = best % size;
            int i = cell / n, j = cell % n;
            if (i == m - 1 && j == n - 1) return (int) dist[best];
            boolean odd = best < size;
            int step = odd ? 1 : -1;
            for (int d = 0; d < 2; d++) {
                int ni = d == 0 ? i + step : i;
                int nj = d == 0 ? j : j + step;
                if (ni >= 0 && ni < m && nj >= 0 && nj < n) {
                    int next = (odd ? size : 0) + ni * n + nj;
                    long cost = dist[best] + (long) (ni + 1) * (nj + 1);
                    if (dist[next] == -1 || cost < dist[next]) dist[next] = cost;
                }
            }
        }
    }
}
