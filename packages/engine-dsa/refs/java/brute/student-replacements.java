import java.util.*;

class Solution {
    public int solve(int[] ranks) {
        int count = 0;
        for (int i = 1; i < ranks.length; i++) {
            boolean better = true;
            for (int j = 0; j < i; j++) if (ranks[j] <= ranks[i]) better = false;
            if (better) count++;
        }
        return count;
    }
}
