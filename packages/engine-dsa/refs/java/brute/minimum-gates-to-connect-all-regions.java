import java.util.*;

class Solution {
    public int solve(String path) {
        Set<String> fence = new HashSet<>();
        Set<String> seen = new HashSet<>();
        int x = 0, y = 0;
        int minX = 0, maxX = 0, minY = 0, maxY = 0;
        for (int p = 0; p < path.length(); p++) {
            char c = path.charAt(p);
            int nx = c == 'E' ? x + 1 : c == 'W' ? x - 1 : x;
            int ny = c == 'N' ? y + 1 : c == 'S' ? y - 1 : y;
            fence.add(nx == x ? "v" + x + "," + Math.min(y, ny) : "h" + Math.min(x, nx) + "," + y);
            x = nx;
            y = ny;
            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
            minY = Math.min(minY, y);
            maxY = Math.max(maxY, y);
        }
        int regions = 0;
        for (int cx = minX - 1; cx <= maxX; cx++) {
            for (int cy = minY - 1; cy <= maxY; cy++) {
                if (seen.contains(cx + "," + cy)) continue;
                regions++;
                seen.add(cx + "," + cy);
                Deque<int[]> queue = new ArrayDeque<>();
                queue.add(new int[] { cx, cy });
                while (!queue.isEmpty()) {
                    int[] q = queue.poll();
                    int qx = q[0], qy = q[1];
                    String[] walls = { "v" + (qx + 1) + "," + qy, "v" + qx + "," + qy, "h" + qx + "," + (qy + 1), "h" + qx + "," + qy };
                    int[][] moves = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
                    for (int d = 0; d < 4; d++) {
                        int ax = qx + moves[d][0], ay = qy + moves[d][1];
                        if (ax < minX - 1 || ax > maxX || ay < minY - 1 || ay > maxY) continue;
                        if (fence.contains(walls[d]) || seen.contains(ax + "," + ay)) continue;
                        seen.add(ax + "," + ay);
                        queue.add(new int[] { ax, ay });
                    }
                }
            }
        }
        return regions - 1;
    }
}
