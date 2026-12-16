import java.util.*;

class Solution {
    public int[] solve(int n, int[] coins) {
        int total = 0;
        for (int c : coins) total += c;
        boolean[] can = new boolean[total + 1];
        can[0] = true;
        int top = 0;
        for (int i = 0; i < n; i++) {
            top += coins[i];
            for (int s = top; s >= coins[i]; s--) if (can[s - coins[i]]) can[s] = true;
        }
        int cnt = 0;
        for (int s = 1; s <= total; s++) if (can[s]) cnt++;
        int[] out = new int[cnt];
        int k = 0;
        for (int s = 1; s <= total; s++) if (can[s]) out[k++] = s;
        return out;
    }
}
