import java.util.*;

class Solution {
    public boolean[] solve(int[][] f, int[][] g) {
        int df = -1, dg = -1;
        for (int[] t : f) if (t[0] > 0 && t[1] > df) df = t[1];
        for (int[] t : g) if (t[0] > 0 && t[1] > dg) dg = t[1];
        return new boolean[] { df <= dg, df >= dg, df == dg };
    }
}
