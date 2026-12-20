import java.util.*;

class Solution {
    private boolean go(int n, int d) {
        if (d * d > n) return true;
        if (n % d == 0) return false;
        return go(n, d + 1);
    }

    public boolean solve(int n) {
        return n >= 2 && go(n, 2);
    }
}
