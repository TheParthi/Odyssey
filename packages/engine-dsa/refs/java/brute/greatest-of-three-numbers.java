import java.util.*;

class Solution {
    public double solve(double a, double b, double c) {
        if (a >= b && a >= c) return a;
        if (b >= a && b >= c) return b;
        return c;
    }
}
