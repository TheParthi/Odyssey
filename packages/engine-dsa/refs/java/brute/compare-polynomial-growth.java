import java.util.*;

class Solution {
    public boolean[] solve(int[][] f, int[][] g) {
        int top = 0;
        for (int[] t : f) top = Math.max(top, t[1]);
        for (int[] t : g) top = Math.max(top, t[1]);
        long[] cf = new long[top + 1];
        long[] cg = new long[top + 1];
        for (int[] t : f) cf[t[1]] += t[0];
        for (int[] t : g) cg[t[1]] += t[0];
        int df = top;
        while (cf[df] == 0) df--;
        int dg = top;
        while (cg[dg] == 0) dg--;
        return new boolean[] { df <= dg, df >= dg, df == dg };
    }
}
