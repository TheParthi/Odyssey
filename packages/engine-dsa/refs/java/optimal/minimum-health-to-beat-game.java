import java.util.*;

class Solution {
    public int solve(int[] damage, int armor) {
        long total = 0;
        int biggest = 0;
        for (int d : damage) { total += d; biggest = Math.max(biggest, d); }
        return (int) (total - Math.min(biggest, armor) + 1);
    }
}
