import java.util.*;

class Solution {
    private int[] s;
    private boolean[] taken;
    private long best = Long.MAX_VALUE;

    public int solve(int[] strength) {
        s = strength;
        taken = new boolean[s.length];
        tryOrder(0, 0);
        return (int) best;
    }

    private void tryOrder(int placed, long time) {
        if (placed == s.length) {
            if (time < best) best = time;
            return;
        }
        for (int i = 0; i < s.length; i++) {
            if (!taken[i]) {
                taken[i] = true;
                tryOrder(placed + 1, time + ((long) s[i] + placed) / (placed + 1));
                taken[i] = false;
            }
        }
    }
}
