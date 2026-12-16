import java.util.*;

class Solution {
    public int solve(int A, int B, int C) {
        int best = A;
        if (B > best) best = B;
        if (C > best) best = C;
        return best;
    }
}
