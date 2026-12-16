import java.util.*;

class Solution {
    private int product(int n) {
        if (n < 10) return n;
        int d = n % 10;
        if (d == 0) return 0;
        return d * product(n / 10);
    }

    public int solve(int N) {
        return product(N);
    }
}
