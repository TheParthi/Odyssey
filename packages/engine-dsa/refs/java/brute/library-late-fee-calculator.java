import java.util.*;

class Solution {
    public int solve(int[] daysLate) {
        int total = 0;
        for (int d : daysLate) {
            int rate = 3;
            if (d == 1) rate = 1;
            else if (d <= 5) rate = 2;
            for (int day = 1; day <= d; day++) total += rate;
        }
        return total;
    }
}
