import java.util.*;

class Solution {
    public int solve(int[] greed, int[] cookies) {
        int[] g = greed.clone();
        Arrays.sort(g);
        boolean[] used = new boolean[cookies.length];
        int fed = 0;
        for (int need : g) {
            int pick = -1;
            for (int k = 0; k < cookies.length; k++)
                if (!used[k] && cookies[k] >= need && (pick == -1 || cookies[k] < cookies[pick])) pick = k;
            if (pick != -1) { used[pick] = true; fed++; }
        }
        return fed;
    }
}
