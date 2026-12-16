import java.util.*;

class Solution {
    public int solve(int n1, int n2) {
        long big = Math.max(n1, n2), small = Math.min(n1, n2), m = big;
        while (m % small != 0) m += big;
        return (int) m;
    }
}
