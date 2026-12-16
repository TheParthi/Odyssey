import java.util.*;

class Solution {
    int[] t;
    int best(int i, long balance) {
        if (i == t.length) return 0;
        int answer = best(i + 1, balance);
        long after = balance + t[i];
        if (after >= 0) answer = Math.max(answer, 1 + best(i + 1, after));
        return answer;
    }
    public int solve(int[] transactions) {
        t = transactions;
        return best(0, 0);
    }
}
