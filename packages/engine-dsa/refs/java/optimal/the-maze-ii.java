import java.util.*;

class Solution {
    public int solve(int[][] maze, int[] start, int[] destination) {
        int rows = maze.length, cols = maze[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int[][] dist = new int[rows][cols];
        for (int[] r : dist) Arrays.fill(r, -1);
        dist[start[0]][start[1]] = 0;
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        heap.add(new int[] { 0, start[0], start[1] });
        while (!heap.isEmpty()) {
            int[] t = heap.poll();
            int d = t[0], y = t[1], x = t[2];
            if (d > dist[y][x]) continue;
            if (y == destination[0] && x == destination[1]) return d;
            for (int[] dd : dirs) {
                int r = y, c = x, steps = 0;
                while (r + dd[0] >= 0 && r + dd[0] < rows && c + dd[1] >= 0 && c + dd[1] < cols && maze[r + dd[0]][c + dd[1]] == 0) { r += dd[0]; c += dd[1]; steps++; }
                if (dist[r][c] == -1 || d + steps < dist[r][c]) { dist[r][c] = d + steps; heap.add(new int[] { d + steps, r, c }); }
            }
        }
        return -1;
    }
}
