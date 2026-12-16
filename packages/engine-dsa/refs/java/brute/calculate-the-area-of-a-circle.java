import java.util.*;

class Solution {
    public double solve(int r) {
        long square = 0;
        for (int k = 0; k < r; k++) square += r;
        double area = 3.14 * square;
        return Math.round(area * 10) / 10.0;
    }
}
