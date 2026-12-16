import java.util.*;

class Solution {
    public int[] solve(int px, int py, int changeX, int changeY) {
        int[] p = { px, py };
        p[0] += changeX;
        p[1] += changeY;
        return p;
    }
}
