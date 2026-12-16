import java.util.*;

class Solution {
    public double solve(double x, int n) {
        double base = x;
        long k = n;
        if (k < 0) { base = 1 / base; k = -k; }
        double result = 1;
        while (k > 0) {
            if (k % 2 == 1) result *= base;
            base *= base;
            k /= 2;
        }
        return result;
    }
}
