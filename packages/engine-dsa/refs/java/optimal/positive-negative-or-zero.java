import java.util.*;

class Solution {
    public String solve(int N) {
        if (N > 0) return "Positive";
        if (N < 0) return "Negative";
        return "Zero";
    }
}
