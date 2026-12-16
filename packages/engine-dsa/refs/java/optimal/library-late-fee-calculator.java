import java.util.*;

class Solution {
    public int solve(int[] daysLate) {
        int total = 0;
        for (int d : daysLate) {
            if (d == 1) total += 1;
            else if (d <= 5) total += 2 * d;
            else total += 3 * d;
        }
        return total;
    }
}
