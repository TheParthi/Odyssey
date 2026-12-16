import java.util.*;

class Solution {
    static class Pt {
        int x, y;
        Pt(int x, int y) { this.x = x; this.y = y; }
    }

    private Pt moved(Pt q, int dx, int dy) {
        return new Pt(q.x + dx, q.y + dy);
    }

    public int[] solve(int px, int py, int changeX, int changeY) {
        Pt p = new Pt(px, py);
        Pt result = moved(p, changeX, changeY);
        p.x = result.x;
        p.y = result.y;
        return new int[]{p.x, p.y};
    }
}
