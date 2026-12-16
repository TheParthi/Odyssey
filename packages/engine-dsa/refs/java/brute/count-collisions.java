import java.util.*;

class Solution {
    public int solve(String directions) {
        int total = 0, n = directions.length();
        for (int i = 0; i < n; i++) {
            char d = directions.charAt(i);
            if (d == 'R') {
                for (int j = i + 1; j < n; j++) if (directions.charAt(j) != 'R') { total++; break; }
            } else if (d == 'L') {
                for (int j = i - 1; j >= 0; j--) if (directions.charAt(j) != 'L') { total++; break; }
            }
        }
        return total;
    }
}
