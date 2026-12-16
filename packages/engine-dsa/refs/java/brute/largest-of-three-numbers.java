import java.util.*;

class Solution {
    public int solve(int A, int B, int C) {
        if (A >= B && A >= C) return A;
        if (B >= A && B >= C) return B;
        return C;
    }
}
