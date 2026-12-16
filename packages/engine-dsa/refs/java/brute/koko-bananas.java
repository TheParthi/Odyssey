import java.util.*;

class Solution {
    public int solve(int[] piles, int h) {
        int top = Arrays.stream(piles).max().getAsInt();
        for (int d = 1; d < top; d++) {
            long total = 0;
            for (int v : piles) total += (v + d - 1) / d;
            if (total <= h) return d;
        }
        return top;
    }
}
