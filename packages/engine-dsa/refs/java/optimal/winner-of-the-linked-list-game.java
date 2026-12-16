import java.util.*;

class Solution {
    public String solve(int[] values) {
        int score = 0;
        for (int i = 0; i + 1 < values.length; i += 2) score += values[i] > values[i + 1] ? 1 : -1;
        return score > 0 ? "Even" : score < 0 ? "Odd" : "Tie";
    }
}
