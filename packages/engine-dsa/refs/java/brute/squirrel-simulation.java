class Solution {
    public int solve(int height, int width, int[] tree, int[] squirrel, int[][] nuts) {
        long best = Long.MAX_VALUE;
        for (int first = 0; first < nuts.length; first++) {
            long total = Math.abs(squirrel[0] - nuts[first][0]) + Math.abs(squirrel[1] - nuts[first][1]);
            total += Math.abs(nuts[first][0] - tree[0]) + Math.abs(nuts[first][1] - tree[1]);
            for (int j = 0; j < nuts.length; j++) if (j != first) total += 2 * (Math.abs(nuts[j][0] - tree[0]) + Math.abs(nuts[j][1] - tree[1]));
            best = Math.min(best, total);
        }
        return (int) best;
    }
}
