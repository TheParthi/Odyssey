import java.util.*;

class Solution {
    public double solve(double x, int n) {
        double base = x;
        long k = n;
        if (k < 0) {
            base = 1 / base;
            k = -k;
        }
        double result = 1;
        for (long i = 0; i < k; i++) result *= base;
        return result;
    }
}
