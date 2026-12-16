import java.util.*;

class Solution {
    private long rev(long m, long acc) {
        if (m == 0) return acc;
        return rev(m / 10, acc * 10 + m % 10);
    }

    public int solve(int n) {
        return (int) rev(n, 0);
    }
}
