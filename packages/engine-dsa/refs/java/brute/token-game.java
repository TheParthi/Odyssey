import java.util.*;

class Solution {
    int n;
    int[] moves;
    boolean wins(int tokens) {
        for (int i = 0; i < n; i++) {
            if (moves[i] > tokens) break;
            if (!wins(tokens - moves[i])) return true;
        }
        return false;
    }
    public String solve(int n, int k, int[] moves) {
        this.n = n;
        this.moves = moves;
        return wins(k) ? "First" : "Second";
    }
}
