import java.util.*;

class Solution {
    public int solve(int[] values) {
        return countFrom(values, 0);
    }

    private int countFrom(int[] values, int at) {
        if (at >= values.length) return 0;
        return 1 + countFrom(values, at + 1);
    }
}
