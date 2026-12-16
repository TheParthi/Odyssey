import java.util.*;

class Solution {
    public String solve(int A, int B) {
        if (A == B) return "Equal";
        return String.valueOf(A > B ? A : B);
    }
}
