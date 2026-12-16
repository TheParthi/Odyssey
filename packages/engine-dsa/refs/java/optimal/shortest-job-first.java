import java.util.*;

class Solution {
    public int solve(int[] bt) {
        int[] order = bt.clone();
        Arrays.sort(order);
        long clock = 0, waited = 0;
        for (int b : order) {
            waited += clock;
            clock += b;
        }
        return (int) Math.floorDiv(waited, (long) bt.length);
    }
}