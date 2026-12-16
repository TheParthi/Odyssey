import java.util.*;

class Solution {
    public int solve(int n, int presses) {
        int width = Math.min(n, 6);
        Set<String> seen = new HashSet<>();
        for (int pick = 0; pick < 16; pick++) {
            int used = (pick & 1) + ((pick >> 1) & 1) + ((pick >> 2) & 1) + ((pick >> 3) & 1);
            if (used > presses || (presses - used) % 2 == 1) continue;
            StringBuilder state = new StringBuilder();
            for (int label = 1; label <= width; label++) {
                int flips = (pick & 1)
                    + (label % 2 == 0 ? (pick >> 1) & 1 : (pick >> 2) & 1)
                    + (label % 3 == 1 ? (pick >> 3) & 1 : 0);
                state.append(flips % 2 == 0 ? '1' : '0');
            }
            seen.add(state.toString());
        }
        return seen.size();
    }
}
