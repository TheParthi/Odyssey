import java.util.*;

class Solution {
    public int solve(int x, int y) {
        int tx = Math.abs(x), ty = Math.abs(y);
        int top = Math.max(tx, ty) + 2;
        int[][] moves = { { 1, 2 }, { 2, 1 }, { 2, -1 }, { 1, -2 }, { -1, -2 }, { -2, -1 }, { -2, 1 }, { -1, 2 } };
        if (tx == 0 && ty == 0) return 0;
        int side = top + 2;
        boolean[][] seen = new boolean[side][side];
        seen[1][1] = true;
        List<int[]> queue = new ArrayList<>();
        queue.add(new int[] { 0, 0 });
        int steps = 0;
        while (true) {
            List<int[]> next = new ArrayList<>();
            for (int[] cur : queue) {
                for (int[] mv : moves) {
                    int nx = cur[0] + mv[0], ny = cur[1] + mv[1];
                    if (nx < -1 || ny < -1 || nx > top || ny > top || seen[nx + 1][ny + 1]) continue;
                    if (nx == tx && ny == ty) return steps + 1;
                    seen[nx + 1][ny + 1] = true;
                    next.add(new int[] { nx, ny });
                }
            }
            queue = next;
            steps++;
        }
    }
}
