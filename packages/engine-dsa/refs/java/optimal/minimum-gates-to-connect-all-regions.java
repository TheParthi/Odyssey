import java.util.*;

class Solution {
    static long key(long t, long x, long y) {
        return (t << 42) | ((x + 1000000) << 21) | (y + 1000000);
    }

    public int solve(String path) {
        Set<Long> points = new HashSet<>();
        Set<Long> edges = new HashSet<>();
        points.add(key(0, 0, 0));
        int x = 0, y = 0;
        for (int i = 0; i < path.length(); i++) {
            char c = path.charAt(i);
            int nx = c == 'E' ? x + 1 : c == 'W' ? x - 1 : x;
            int ny = c == 'N' ? y + 1 : c == 'S' ? y - 1 : y;
            edges.add(nx == x ? key(1, x, Math.min(y, ny)) : key(2, Math.min(x, nx), y));
            points.add(key(0, nx, ny));
            x = nx;
            y = ny;
        }
        return edges.size() - points.size() + 1;
    }
}
