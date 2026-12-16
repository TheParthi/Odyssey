import java.util.*;

class Solution {
    public int solve(int[] ranks) {
        int chosen = ranks[0], count = 0;
        for (int i = 1; i < ranks.length; i++) {
            if (ranks[i] < chosen) {
                chosen = ranks[i];
                count++;
            }
        }
        return count;
    }
}
