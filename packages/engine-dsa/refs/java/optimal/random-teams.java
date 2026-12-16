import java.util.*;

class Solution {
    public int[] solve(int n, int m) {
        long big = n - m + 1;
        long high = big * (big - 1) / 2;
        long q = n / m, r = n % m;
        long low = r * (q + 1) * q / 2 + (m - r) * q * (q - 1) / 2;
        return new int[] {(int) low, (int) high};
    }
}
