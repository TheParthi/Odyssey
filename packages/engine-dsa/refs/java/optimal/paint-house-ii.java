class Solution {
    public int solve(int[][] costs) {
        int k = costs[0].length;
        long min1 = 0, min2 = 0, INF = Long.MAX_VALUE / 4;
        int idx = -1;
        for (int[] row : costs) {
            long a = INF, b = INF;
            int at = -1;
            for (int c = 0; c < k; c++) {
                long cost = row[c] + (c == idx ? min2 : min1);
                if (cost < a) { b = a; a = cost; at = c; } else if (cost < b) b = cost;
            }
            min1 = a; min2 = b; idx = at;
        }
        return (int) min1;
    }
}
