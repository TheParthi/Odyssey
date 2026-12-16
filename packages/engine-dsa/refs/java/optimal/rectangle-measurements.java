import java.util.*;

class Solution {
    public double[] solve(double length, double width) {
        long a = (long) Math.floor(length * 1000 + 0.5);
        long b = (long) Math.floor(width * 1000 + 0.5);
        return new double[] { (a * b) / 1000000.0, (2 * (a + b)) / 1000.0 };
    }
}
