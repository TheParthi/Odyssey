import java.util.*;

class Solution {
    public int solve(int k, int w, int[] profits, int[] capital) {
        boolean[] done = new boolean[profits.length];
        int money = w;
        for (int round = 0; round < k; round++) {
            int pick = -1;
            for (int i = 0; i < profits.length; i++)
                if (!done[i] && capital[i] <= money && (pick == -1 || profits[i] > profits[pick])) pick = i;
            if (pick == -1) break;
            done[pick] = true;
            money += profits[pick];
        }
        return money;
    }
}
