import java.util.*;

class Solution {
    static class Point { int x, y; Point(int px, int py) { x = px; y = py; } }
    public int[] solve(int x, int y) {
        Point p = new Point(x, y);
        return new int[] { p.x, p.y };
    }
}
