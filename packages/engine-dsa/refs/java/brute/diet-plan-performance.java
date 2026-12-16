import java.util.*;

class Solution {
    public int solve(int[] calories, int k, int lower, int upper) {
        int points = 0;
        for (int i = 0; i + k <= calories.length; i++) {
            long total = 0;
            for (int j = i; j < i + k; j++) total += calories[j];
            if (total < lower) points--;
            else if (total > upper) points++;
        }
        return points;
    }
}
