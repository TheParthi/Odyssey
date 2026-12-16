import java.util.*;

class Solution {
    static class St {
        int d, r, c;
        String p;

        St(int d, String p, int r, int c) {
            this.d = d;
            this.p = p;
            this.r = r;
            this.c = c;
        }
    }

    public String solve(int[][] maze, int[] ball, int[] hole) {
        int rows = maze.length, cols = maze[0].length;
        int[][] dirs = { { 1, 0 }, { 0, -1 }, { 0, 1 }, { -1, 0 } };
        String letters = "dlru";
        int[][] dist = new int[rows][cols];
        for (int[] row : dist) Arrays.fill(row, Integer.MAX_VALUE);
        String[][] path = new String[rows][cols];
        for (String[] row : path) Arrays.fill(row, "");
        dist[ball[0]][ball[1]] = 0;
        PriorityQueue<St> pq = new PriorityQueue<>((x, y) -> x.d != y.d ? Integer.compare(x.d, y.d) : x.p.compareTo(y.p));
        pq.add(new St(0, "", ball[0], ball[1]));
        while (!pq.isEmpty()) {
            St s = pq.poll();
            if (s.r == hole[0] && s.c == hole[1]) return s.p;
            if (s.d > dist[s.r][s.c] || (s.d == dist[s.r][s.c] && s.p.compareTo(path[s.r][s.c]) > 0)) continue;
            for (int k = 0; k < 4; k++) {
                int dr = dirs[k][0], dc = dirs[k][1];
                int r = s.r, c = s.c, steps = 0;
                while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] == 0 && !(r == hole[0] && c == hole[1])) {
                    r += dr;
                    c += dc;
                    steps++;
                }
                String np = s.p + letters.charAt(k);
                int nd = s.d + steps;
                if (nd < dist[r][c] || (nd == dist[r][c] && np.compareTo(path[r][c]) < 0)) {
                    dist[r][c] = nd;
                    path[r][c] = np;
                    pq.add(new St(nd, np, r, c));
                }
            }
        }
        return "impossible";
    }
}
