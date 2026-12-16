import java.util.*;

class Solution {
    public double solve(double a, double b, double c) {
        double best = a;
        if (b > best) best = b;
        if (c > best) best = c;
        return best;
    }
}
