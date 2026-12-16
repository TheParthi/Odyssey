import java.util.*;

class Solution {
    private long paths(int r, int c) {
        if (r == 0 || c == 0) return 1;
        return paths(r - 1, c) + paths(r, c - 1);
    }

    public int solve(int m, int n) {
        return (int) paths(m - 1, n - 1);
    }
}
