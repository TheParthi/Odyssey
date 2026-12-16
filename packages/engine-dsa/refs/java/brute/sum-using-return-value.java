import java.util.*;

class Solution {
    static int add(int x, int y) {
        long total = x;
        int step = y < 0 ? -1 : 1;
        long n = Math.abs((long) y);
        for (long k = 0; k < n; k++) total += step;
        return (int) total;
    }
    public int solve(int a, int b) {
        int result = add(a, b);
        return result;
    }
}
