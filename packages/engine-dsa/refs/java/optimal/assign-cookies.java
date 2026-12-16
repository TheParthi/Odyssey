import java.util.*;

class Solution {
    public int solve(int[] greed, int[] cookies) {
        int[] g = greed.clone(), c = cookies.clone();
        Arrays.sort(g);
        Arrays.sort(c);
        int child = 0;
        for (int k = 0; k < c.length; k++) if (child < g.length && c[k] >= g[child]) child++;
        return child;
    }
}