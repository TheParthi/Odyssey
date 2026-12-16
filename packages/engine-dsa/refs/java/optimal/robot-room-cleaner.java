import java.util.*;

class Robot {
    private static final int[] DR = { -1, 0, 1, 0 };
    private static final int[] DC = { 0, 1, 0, -1 };
    private final int[][] room;
    private int r, c, dir;
    final List<int[]> cleaned = new ArrayList<>();
    private final Set<Long> done = new HashSet<>();

    Robot(int[][] room, int row, int col) { this.room = room; r = row; c = col; }

    boolean move() {
        int nr = r + DR[dir], nc = c + DC[dir];
        if (nr < 0 || nr >= room.length || nc < 0 || nc >= room[nr].length || room[nr][nc] != 1) return false;
        r = nr;
        c = nc;
        return true;
    }

    void turnRight() { dir = (dir + 1) % 4; }

    void clean() { if (done.add((long) r * 1000 + c)) cleaned.add(new int[] { r, c }); }
}

class Solution {
    private static final int[] DR = { -1, 0, 1, 0 };
    private static final int[] DC = { 0, 1, 0, -1 };
    private Robot robot;
    private final Set<Long> seen = new HashSet<>();

    public int[][] solve(int[][] room, int row, int col) {
        robot = new Robot(room, row, col);
        explore(0, 0, 0);
        List<int[]> out = robot.cleaned;
        out.sort((p, q) -> p[0] != q[0] ? Integer.compare(p[0], q[0]) : Integer.compare(p[1], q[1]));
        return out.toArray(new int[0][]);
    }

    private void goBack() {
        robot.turnRight();
        robot.turnRight();
        robot.move();
        robot.turnRight();
        robot.turnRight();
    }

    private void explore(int r, int c, int dir) {
        seen.add(((long) r << 32) ^ (c & 0xffffffffL));
        robot.clean();
        for (int k = 0; k < 4; k++) {
            int nd = (dir + k) % 4, nr = r + DR[nd], nc = c + DC[nd];
            if (!seen.contains(((long) nr << 32) ^ (nc & 0xffffffffL)) && robot.move()) {
                explore(nr, nc, nd);
                goBack();
            }
            robot.turnRight();
        }
    }
}
